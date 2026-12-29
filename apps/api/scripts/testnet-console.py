#!/usr/bin/env python3
"""Local console with real TESTNET provisioning, isolated from simulated records.

Never prints signing secrets, service keys, tokens or database credentials.
No PUBLIC transactions, contract deployments or domain-verification bypasses.
"""
import argparse
import importlib.util
import json
import os
from pathlib import Path
import secrets
import subprocess

ROOT = Path(__file__).resolve().parents[1]
STATE = ROOT / ".local" / "testnet-runtime.json"
CONFIG = ROOT / ".local" / "testnet-deployment.json"


def state():
    STATE.parent.mkdir(mode=0o700, exist_ok=True)
    if not STATE.exists():
        values = {k: secrets.token_hex(32) for k in ("access", "refresh", "control", "outbox")}
        with os.fdopen(os.open(STATE, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w") as handle:
            json.dump(values, handle)
    os.chmod(STATE, 0o600)
    import fcntl
    with STATE.open("r+") as handle:
        fcntl.flock(handle, fcntl.LOCK_EX)
        values = json.load(handle)
        if "paymaster" not in values:
            values["paymaster"] = secrets.token_hex(32)
            handle.seek(0)
            json.dump(values, handle)
            handle.truncate()
            handle.flush()
            os.fsync(handle.fileno())
        return values


def environment():
    spec = importlib.util.spec_from_file_location("local_console", ROOT / "scripts" / "local-console.py")
    local = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(local)
    env = local.environment()
    values = state()
    env.update({
        "LOCAL_SANDBOX": "false", "CONSOLE_NETWORKS": "TESTNET", "LOCAL_EMAIL_CAPTURE": "true",
        "PAYMASTER_PROVISIONING_ENABLED": "true",
        "SOCKETFI_PAYMASTER_API_URL": "https://127.0.0.1:6062",
        "DATABASE_URL": env["DATABASE_URL"] + "_testnet",
        "JWT_ACCESS_SECRET": values["access"], "JWT_REFRESH_SECRET": values["refresh"],
        "SOCKETFI_PROJECT_CONTROL_PLANE_KEY": values["control"],
        "SOCKETFI_TENANT_API_URL": "https://127.0.0.1:6062",
        "SOCKETFI_PROJECT_CONTROL_PLANE_URL": "https://127.0.0.1:6063/api/v1/internal/socketfi",
        "INTERNAL_TLS_PORT": "6063", "INTERNAL_TLS_CERT": str(ROOT / ".local" / "testnet-cert.pem"),
        "INTERNAL_TLS_KEY": str(ROOT / ".local" / "testnet-key.pem"),
        "NODE_EXTRA_CA_CERTS": str(ROOT / ".local" / "testnet-cert.pem"),
    })
    return env, values


def config():
    if not CONFIG.exists():
        raise SystemExit("Configure .local/testnet-deployment.json with factory, wasm, rpcUrl and registrarIdentity first.")
    data = json.loads(CONFIG.read_text())
    from urllib.parse import urlparse
    import re
    if set(data) != {"factory", "wasm", "rpcUrl", "registrarIdentity"} or not re.fullmatch(r"C[A-Z2-7]{55}", data["factory"]) or not re.fullmatch(r"[a-f0-9]{64}", data["wasm"]) or urlparse(data["rpcUrl"]).scheme != "https" or not re.fullmatch(r"[A-Za-z0-9_-]+", data["registrarIdentity"]):
        raise SystemExit("Invalid local TESTNET deployment configuration.")
    return data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["setup", "start", "tenant-api", "tenant-check", "check"])
    parser.add_argument("--api-dir", type=Path, default=ROOT.parent / "socketfi-sdk" / "apps" / "api")
    args = parser.parse_args()
    env, values = environment()
    def run(*cmd, **kw):
        return subprocess.run(cmd, cwd=ROOT, env=env, check=True, **kw)
    if args.action == "setup":
        run("docker", "compose", "-f", "compose.local.yml", "up", "-d", "--wait")
        db = "socketfi_console_local_testnet"
        exists = run("docker", "compose", "-f", "compose.local.yml", "exec", "-T", "postgres", "psql", "-U", "socketfi_local", "-d", "socketfi_console_local", "-tAc", f"SELECT 1 FROM pg_database WHERE datname='{db}'", capture_output=True, text=True)
        if exists.stdout.strip() != "1":
            run("docker", "compose", "-f", "compose.local.yml", "exec", "-T", "postgres", "createdb", "-U", "socketfi_local", db)
        if not Path(env["INTERNAL_TLS_CERT"]).exists():
            run("openssl", "req", "-x509", "-newkey", "rsa:3072", "-sha256", "-days", "30", "-nodes",
                "-keyout", env["INTERNAL_TLS_KEY"], "-out", env["INTERNAL_TLS_CERT"], "-subj", "/CN=SocketFi local TESTNET",
                "-addext", "subjectAltName=IP:127.0.0.1,DNS:localhost", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            os.chmod(env["INTERNAL_TLS_KEY"], 0o600)
        run("npx", "prisma", "migrate", "deploy")
        run("npm", "run", "build")
        run("docker", "compose", "-f", "compose.testnet.yml", "up", "-d", "--wait")
        run("docker", "compose", "-f", "compose.testnet.yml", "exec", "-T", "mongo", "mongosh", "--port", "27829", "--quiet", "--eval",
            'try { rs.status(); } catch(e) { if(e.code === 94) rs.initiate({_id:"socketfi-tenant-testnet",members:[{_id:0,host:"127.0.0.1:27829"}]}); else throw e; }', stdout=subprocess.DEVNULL)
        print("Isolated real-TESTNET databases and local TLS prepared. Simulated records were not copied.")
    elif args.action == "start":
        config()
        os.chdir(ROOT)
        os.execvpe("node", ["node", "dist/src/server.js"], env)
    elif args.action in ("tenant-api", "tenant-check"):
        deployment = config()
        secret = subprocess.run(["stellar", "keys", "secret", deployment["registrarIdentity"]], capture_output=True, text=True, check=True).stdout.strip()
        import base64
        env.update({
            "PAYMASTER_ENCRYPTION_KEY": base64.b64encode(bytes.fromhex(values["paymaster"])).decode(),
            "SOCKETFI_LOCAL_TESTNET": "true", "MONGODB_URI": "mongodb://127.0.0.1:27829/socketfi_tenant_testnet?replicaSet=socketfi-tenant-testnet&directConnection=true",
            "SOCKETFI_TENANT_TESTNET_FACTORY_ID": deployment["factory"], "SOCKETFI_TENANT_TESTNET_WASM_HASH": deployment["wasm"],
            "SOCKETFI_TENANT_TESTNET_RPC_URL": deployment["rpcUrl"], "SOCKETFI_TENANT_TESTNET_REGISTRAR_SECRET": secret,
            "SOCKETFI_TENANT_TESTNET_MAX_FEE_STROOPS": "10000000", "SOCKETFI_TENANT_WORKER_ENABLED": "true",
            "SOCKETFI_TENANT_OUTBOX_KEY_ID": "local-testnet-1", "SOCKETFI_TENANT_OUTBOX_KEYS": json.dumps({"local-testnet-1": base64.b64encode(bytes.fromhex(values["outbox"])).decode()}),
            "LOCAL_TLS_CERT": env["INTERNAL_TLS_CERT"], "LOCAL_TLS_KEY": env["INTERNAL_TLS_KEY"],
            # BLS account creation requires the real operator pool; never fake it.
            "SOCKETFI_TENANT_ACCOUNTS_ENABLED": "false",
        })
        policy_file = ROOT / ".local" / "testnet-sponsor-policies.json"
        if policy_file.exists():
            policies = json.loads(policy_file.read_text())
            if not isinstance(policies, dict) or any(not key.endswith(":TESTNET") for key in policies):
                raise SystemExit("Local sponsorship policies must be TESTNET-only.")
            env["SOCKETFI_MANAGED_SPONSOR_POLICIES"] = json.dumps(policies)
        # Optional operator-managed real nodes. Never invent a fallback node pool.
        node_file = ROOT / ".local" / "testnet-bls-nodes.json"
        if node_file.exists():
            import stat
            if stat.S_IMODE(node_file.stat().st_mode) & 0o077:
                raise SystemExit("Protect .local/testnet-bls-nodes.json with owner-only permissions.")
            nodes = json.loads(node_file.read_text()).get("nodes", [])
            from urllib.parse import urlparse
            import re
            if len(nodes) != 3 or len({n.get("id") for n in nodes}) != 3:
                raise SystemExit("Configure three distinct real TESTNET BLS nodes.")
            for n in nodes:
                u = urlparse(n.get("url", ""))
                if u.scheme != "https" or u.hostname != "127.0.0.1" or u.port not in (16101,16102,16103) or u.path or u.query or u.fragment or u.username or not re.fullmatch(r"[A-Za-z0-9_-]{43,128}", n.get("token", "")):
                    raise SystemExit("Invalid local TESTNET BLS tunnel configuration.")
            trust = ROOT / ".local" / "testnet-trust.pem"
            if not trust.exists():
                raise SystemExit("Install the node public certificates in .local/testnet-trust.pem first.")
            env["NODE_EXTRA_CA_CERTS"] = str(trust)
            env["SOCKETFI_TENANT_BLS_TESTNET_NODES"] = json.dumps([
                {k: n[k] for k in ("id", "url", "clientId", "token")} for n in nodes])
            env["SOCKETFI_TENANT_ACCOUNTS_ENABLED"] = "true"
        api = args.api_dir.resolve()
        os.chdir(api)
        command = ["node", "scripts/check-tenant-accounts.js", "TESTNET"] if args.action == "tenant-check" else ["node", "scripts/run-tenant-testnet.js"]
        os.execvpe("node", command, env)
    else:
        deployment = config()
        print("Network: TESTNET; simulated: false; production disabled; local email capture enabled.")
        print("Factory:", deployment["factory"])
        print("Tenant WASM:", deployment["wasm"])
        print("Account creation requires a separately configured real BLS operator pool.")


if __name__ == "__main__":
    main()
