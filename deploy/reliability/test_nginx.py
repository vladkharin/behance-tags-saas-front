"""Exercise the actual snippets in a private, disposable nginx, without proxy changes."""
from pathlib import Path
import tempfile
import json
import re
import http.client
import shutil
import socket
import subprocess
import time

base = Path(__file__).resolve().parent
nginx = shutil.which("nginx")
assert nginx, "nginx is required for this integration test"
host = "beranked.domcraft.digital"
api_host = "behance-api.domcraft.digital"
origin = "https://" + host
probe = "v1.qa.aaaaaaaaaaaaaaaa.bbbbbbbbbbbbbbbb.events.timeout.45000"

with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    # A root-started nginx drops privileges before serving the fixtures.
    root.chmod(0o711)
    for subdir in ("assets", "_br", "_br/open"):
        (root / subdir).mkdir()
        (root / subdir).chmod(0o755)
    fixtures = {
        "/assets/index-AB_cd-09.js": b"/* hashed JS */",
        "/assets/index-AB_cd-09.css": b"/* hashed CSS */",
        "/assets/index.js": b"/* mutable JS */",
        "/assets/index.css": b"/* mutable CSS */",
        "/_br/open/index.html": b"<!doctype html><title>Test start page</title>",
    }
    for path, data in fixtures.items():
        file = root / path.lstrip("/")
        file.write_bytes(data)
        file.chmod(0o644)
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    conf = (base / "beranked-observability.conf").read_text().replace(":443", ":" + str(port))
    snippet = (base / "beranked-network.conf").read_text()
    # Keep the long timeout at server scope. The other test hosts inherit
    # zero below, so we can also observe isolation without waiting 150 s.
    assert not re.search(r"(?m)^\s*keepalive_timeout\b", conf)
    assert re.findall(r"(?m)^\s*keepalive_timeout\s+(\S+?)(?:\s+\S+)?\s*;", snippet) == ["150s"]
    local = f"""daemon off;
    pid {root}/nginx.pid;
    error_log {root}/error.log;
    events {{ worker_connections 128; }}
    http {{
        keepalive_timeout 0;
        types {{ text/html html; text/css css; application/javascript js; }}
        access_log {root}/default.log;
        {conf}
        server {{
            listen 127.0.0.1:{port};
            server_name {host};
            root {root};
            {snippet}
            location = /scraper/123/analyze {{ return 200 "ok"; }}
            location / {{ try_files $uri =404; }}
        }}
        server {{
            listen 127.0.0.1:{port};
            server_name {api_host};
            location / {{ return 200 "api"; }}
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
        expected_default = []
        expected_timed = []

        def check_get(path, status, domain=host):
            connection.request("GET", path, headers={"Host": domain})
            response = connection.getresponse()
            body = response.read()
            assert response.status == status, (domain, path, response.status, body[:100])
            assert response.will_close == (domain != host or status == 400), (domain, path, response.headers)
            expected_default.append(path)
            if domain in (host, api_host):
                expected_timed.append((domain, str(status)))
            return body, response.headers

        def request(method="POST", path="/_br/net", value=probe, site=origin, domain=host):
            connection.request(method, path, headers={"Host": domain, "X-BeRanked-Measure": value,
                                                     "User-Agent": "Mozilla/5.0", "Origin": site})
            response = connection.getresponse()
            response.read()
            return response.status
        check_get("/scraper/123/analyze?hidden=secret", 200)
        check_get("/", 200, "other.example")
        for ext, mime in (("js", "application/javascript"), ("css", "text/css")):
            path = "/assets/index-AB_cd-09." + ext
            body, headers = check_get(path, 200)
            assert body == fixtures[path] and headers.get_content_type() == mime
            assert headers.get_all("Cache-Control") == ["public, max-age=31536000, immutable"], headers
            path = "/assets/index." + ext
            body, headers = check_get(path, 200)
            assert body == fixtures[path]
            assert "immutable" not in ",".join(headers.get_all("Cache-Control", [])).lower(), headers
            _, headers = check_get("/assets/index-NO_FILE1." + ext, 404)
            assert "immutable" not in ",".join(headers.get_all("Cache-Control", [])).lower(), headers

        body, headers = check_get("/_br/open/", 200)
        assert body == fixtures["/_br/open/index.html"] and headers.get_content_type() == "text/html"
        assert headers.get_all("Cache-Control") == ["private, max-age=604800, immutable"], headers
        assert headers.get_all("X-Robots-Tag") == ["noindex"], headers
        _, headers = check_get("/_br/open/missing.html", 404)
        assert "immutable" not in ",".join(headers.get_all("Cache-Control", [])).lower(), headers
        _, headers = check_get("/_br/open/?next=other", 400)
        assert "immutable" not in ",".join(headers.get_all("Cache-Control", [])).lower(), headers
        body, headers = check_get("/_br/ready", 204)
        assert not body and headers.get_all("Cache-Control") == ["no-store"], headers
        assert headers.get_all("X-BeRanked-Ready") == ["1"], headers
        _, headers = check_get("/_br/ready?next=other", 400)
        assert "X-BeRanked-Ready" not in headers, headers
        for domain, marker in ((api_host, b"api"), ("other.example", b"other")):
            for path in ("/assets/index-AB_cd-09.js", "/assets/index-AB_cd-09.css", "/_br/open/", "/_br/ready"):
                body, headers = check_get(path, 200, domain)
                assert body == marker
                assert not any(key in headers for key in ("Cache-Control", "X-Robots-Tag", "X-BeRanked-Ready")), headers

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
    timings = [json.loads(line) for line in (root / "beranked-timing.log").read_text().splitlines()]
    assert [(row["host"], row["status"]) for row in timings] == expected_timed, timings
    assert timings[0]["area"] == "scan" and timings[0]["host"] == host and "secret" not in str(timings)
    assert len((root / "default.log").read_text().splitlines()) == len(expected_default)
    client = (root / "beranked-client.log").read_text().splitlines()
    assert len(client) == 1 + statuses.count(204)
    for line in client:
        row = json.loads(line)
        assert row["metric"] == probe and row["class"] == "browser" and row["status"] == "204"
    print("nginx passed: cache scope, keepalive, start page, readiness, status, allowlist, origin, privacy, rate limit, log inheritance")
