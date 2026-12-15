"""Exercise the actual snippets in a private, disposable nginx, without proxy changes."""
from pathlib import Path
import tempfile
import json
import http.client
import shutil
import socket
import subprocess
import time

base = Path(__file__).resolve().parent
nginx = shutil.which("nginx")
assert nginx, "nginx is required for this integration test"
host = "beranked.domcraft.digital"
origin = "https://" + host
probe = "v1.qa.aaaaaaaaaaaaaaaa.bbbbbbbbbbbbbbbb.events.timeout.45000"

with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    conf = (base / "beranked-observability.conf").read_text().replace(":443", ":" + str(port))
    snippet = (base / "beranked-network.conf").read_text()
    local = f"""daemon off;
    pid {root}/nginx.pid;
    error_log {root}/error.log;
    events {{ worker_connections 128; }}
    http {{
        access_log {root}/default.log;
        {conf}
        server {{
            listen 127.0.0.1:{port};
            server_name {host} behance-api.domcraft.digital;
            root {root};
            {snippet}
            location / {{ return 200 "ok"; }}
        }}
        server {{
            listen 127.0.0.1:{port};
            server_name other.example;
            location / {{ return 200 "other"; }}
        }}
    }}"""
    (root / "nginx.conf").write_text(local.replace("/var/log/nginx/beranked", tmp))
    (root / "logs").mkdir()
    cmd = [nginx, "-p", tmp + "/", "-c", "nginx.conf", "-e", "stderr"]
    subprocess.run(cmd + ["-t"], check=True)
    child = subprocess.Popen(cmd)
    try:
        for _ in range(60):
            try:
                connection = http.client.HTTPConnection("127.0.0.1", port, timeout=2)
                connection.connect()
                break
            except OSError:
                time.sleep(0.05)
        def request(method="POST", path="/_br/net", value=probe, site=origin, domain=host):
            connection.request(method, path, headers={"Host": domain, "X-BeRanked-Measure": value,
                                                     "User-Agent": "Mozilla/5.0", "Origin": site})
            response = connection.getresponse()
            response.read()
            return response.status
        assert request("GET", "/scraper/123/analyze?hidden=secret") == 200
        assert request("GET", "/", domain="other.example") == 200
        assert request("GET") == 405
        assert request(site="https://other.example") == 403
        assert request(value=probe.replace("events", "secret")) == 400
        assert request(path="/_br/net?secret") == 400
        assert request() == 204
        statuses = [request() for _ in range(42)]
        assert set(statuses) == {204, 429}, statuses
        connection.close()
    finally:
        child.terminate()
        child.wait(timeout=5)
    timing = json.loads((root / "beranked-timing.log").read_text())
    assert timing["area"] == "scan" and timing["host"] == host and "secret" not in str(timing)
    assert len((root / "default.log").read_text().splitlines()) == 2
    client = (root / "beranked-client.log").read_text().splitlines()
    assert len(client) == 1 + statuses.count(204)
    for line in client:
        row = json.loads(line)
        assert row["metric"] == probe and row["class"] == "browser" and row["status"] == "204"
    print("nginx passed: scope, status, allowlist, origin, privacy, rate limit, log inheritance")
