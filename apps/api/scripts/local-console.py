#!/usr/bin/env python3
"""Isolated local console. Never reads project .env or prints credentials."""
import argparse
import json
import os
from pathlib import Path
import secrets
import subprocess

ROOT = Path(__file__).resolve().parents[1]
STATE = ROOT / ".local" / "runtime.json"


def environment():
    if not STATE.exists():
        STATE.parent.mkdir(mode=0o700, exist_ok=True)
        values = {key: secrets.token_hex(32) for key in ("database", "access", "refresh")}
        descriptor = os.open(STATE, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(descriptor, "w") as handle:
            json.dump(values, handle)
    values = json.loads(STATE.read_text())
    os.chmod(STATE, 0o600)
    # Preserve tool paths, but do not inherit application credentials.
    result = {key: value for key, value in os.environ.items()
              if key in ("PATH", "HOME", "TMPDIR", "LANG", "DOCKER_HOST", "DOCKER_CONTEXT")}
    result.update({
        "NODE_ENV": "development", "LOCAL_SANDBOX": "true", "HOST": "127.0.0.1", "PORT": "6061",
        "DATABASE_URL": "postgresql://socketfi_local:" + values["database"] + "@127.0.0.1:25433/socketfi_console_local",
        "LOCAL_DB_PASSWORD": values["database"], "JWT_ACCESS_SECRET": values["access"],
        "JWT_REFRESH_SECRET": values["refresh"],
        "CORS_ORIGIN": "http://127.0.0.1:5177,http://localhost:5177",
        "SMTP_HOST": "127.0.0.1", "SMTP_PORT": "1027", "SMTP_FROM": "info@socket.fi",
        "DOTENV_CONFIG_PATH": str(ROOT / ".local" / "unused.env"),
    })
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["setup", "start", "stop", "test"])
    args = parser.parse_args()
    env = environment()
    def run(*command):
        subprocess.run(command, cwd=ROOT, env=env, check=True)
    if args.action == "setup":
        run("docker", "compose", "-f", "compose.local.yml", "up", "-d", "--wait")
        if not (ROOT / "node_modules").exists():
            run("npm", "ci")
        run("npx", "prisma", "generate")
        run("npx", "prisma", "migrate", "deploy")
        run("npm", "run", "build")
        print("Local services ready. Start the API with: python3 scripts/local-console.py start")
    elif args.action == "start":
        os.chdir(ROOT)
        os.execvpe("node", ["node", "dist/src/server.js"], env)
    elif args.action == "test":
        run("node", "--test", "test/local-development-policy.test.mjs")
        run("node", "--test", "test/local-console.test.mjs")
        run("node", "--test", "test/project-identifiers.test.mjs")
        run("node", "--test", "test/http-boundaries.test.mjs")
        bridge_env = {**env, "LOCAL_SANDBOX": "false", "NODE_ENV": "test",
                      "SOCKETFI_PROJECT_CONTROL_PLANE_KEY": secrets.token_hex(32)}
        subprocess.run(["node", "--test", "test/tenant-console-bridge.test.mjs"], cwd=ROOT, env=bridge_env, check=True)
        testnet_env = {**bridge_env, "CONSOLE_NETWORKS": "TESTNET", "PAYMASTER_PROVISIONING_ENABLED": "false", "LOCAL_EMAIL_CAPTURE": "true"}
        subprocess.run(["node", "--test", "test/testnet-console.test.mjs"], cwd=ROOT, env=testnet_env, check=True)
    else:
        run("docker", "compose", "-f", "compose.local.yml", "stop")


if __name__ == "__main__":
    main()
