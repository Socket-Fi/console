#!/usr/bin/env python3
"""Keep the three configured real TESTNET nodes accessible over verified SSH."""
import json, re, signal, subprocess, time
from pathlib import Path
from urllib.parse import urlparse
root = Path(__file__).resolve().parents[1]
nodes = json.loads((root / ".local/testnet-bls-nodes.json").read_text())["nodes"]
if len(nodes) != 3:
    raise SystemExit("Configure three TESTNET nodes first.")
processes = []
commands = []
retry_at = []
failures = []
def stop(_signal=None, _frame=None):
    raise KeyboardInterrupt
signal.signal(signal.SIGTERM, stop)
try:
    ports = set()
    for n in nodes:
        u = urlparse(n["url"])
        if u.scheme != "https" or u.hostname != "127.0.0.1" or u.port not in (16101,16102,16103) or u.port in ports or not re.fullmatch(r"[a-zA-Z0-9_-]+@[a-zA-Z0-9.-]+",n["ssh"]):
            raise ValueError("Invalid tunnel configuration")
        ports.add(u.port)
        command = ["ssh", "-N", "-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=yes",
            "-o", "ExitOnForwardFailure=yes", "-o", "ConnectTimeout=10", "-o", "ServerAliveInterval=20", "-o", "ServerAliveCountMax=3",
            "-i", str(Path.home()/".ssh/id_ed25519"), "-L", f"127.0.0.1:{u.port}:127.0.0.1:3015", n["ssh"]]
        commands.append(command)
        processes.append(subprocess.Popen(command))
        retry_at.append(0)
        failures.append(0)
    print("Three TESTNET SSH tunnels started; keep this process running.", flush=True)
    while True:
        for i, process in enumerate(processes):
            if process.poll() is None: continue
            now = time.monotonic()
            if not retry_at[i]:
                failures[i] += 1
                retry_at[i] = now + min(60, 5 * failures[i])
                print(f"TESTNET tunnel {nodes[i]['id']} disconnected; reconnect scheduled.", flush=True)
            elif now >= retry_at[i]:
                processes[i] = subprocess.Popen(commands[i])
                retry_at[i] = 0
        time.sleep(1)
except KeyboardInterrupt:
    pass
finally:
    for p in processes:
        if p.poll() is None: p.terminate()
    for p in processes:
        try: p.wait(timeout=5)
        except subprocess.TimeoutExpired: p.kill(); p.wait()
