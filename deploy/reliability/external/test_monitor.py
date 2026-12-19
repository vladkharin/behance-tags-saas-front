"""Offline regression checks. API calls are simulated."""
import contextlib
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import urllib.error

import monitor as m


def complete(**kwargs):
    row = {"status": "finished", "statusCode": 200, "timings": {"total": 42.1},
           "tls": {"authorized": True}, "rawBody": "<title>BeRanked</title>"}
    return dict(row, **kwargs)


def result(state="ok"):
    return {key: {"state": state, "total": 42} for key in m.KEYS}


class Classify(unittest.TestCase):
    def test_api_services(self):
        for db, scanner, expected in (("up", "up", "ok"), ("down", "up", "content_error"),
                                      ("up", "down", "content_error")):
            body = json.dumps({"status": "ok", "services": {"database": db, "scanner": scanner}})
            self.assertEqual(m.classify("api", complete(rawBody=body))["state"], expected)
        self.assertEqual(m.classify("api", complete())["state"], "content_error")

    def test_web_and_sanitization(self):
        row = complete(rawBody="BeRanked <email>", rawHeaders="Set-Cookie: token", resolvedAddress="IP")
        self.assertEqual(m.classify("web", row), {"http": 200, "state": "ok", "total": 42})
        self.assertEqual(m.classify("web", complete(rawBody="Access denied"))["state"], "content_error")
        self.assertEqual(m.classify("web", complete(statusCode=503))["state"], "http_error")
        self.assertEqual(m.classify("web", complete(tls={"authorized": False}))["state"], "unreachable")
        self.assertEqual(m.classify("web", complete(tls=None))["state"], "unknown")

    def test_network_paths(self):
        for source in ("internal", "resolver", None, "target"):
            row = {"status": "failed", "failureSource": source, "rawOutput": "sensitive"}
            output = m.classify("api", row)
            self.assertEqual(output["state"], "unreachable" if source == "target" else "unknown")
            self.assertNotIn("sensitive", str(output))


class Provider(unittest.TestCase):
    @patch("monitor.time.sleep")
    @patch("monitor.request")
    def test_cached_poll_and_missing_country(self, request, sleep):
        request.side_effect = [
            ({"id": "test", "probesCount": 1}, None),
            ({"status": "in-progress"}, '"etag"'),
            (None, '"etag"'),
            ({"status": "finished", "type": "http", "target": "beranked.domcraft.digital",
              "results": [{"probe": {"country": "RU"}, "result": complete()}]}, None)]
        result = m.measure("web")
        self.assertEqual(result["DE"], m.problem("missing_probe"))
        self.assertEqual(result["RU"]["state"], "ok")
        self.assertEqual(sleep.call_count, 3)
        self.assertEqual(request.call_args[1]["etag"], '"etag"')
        payload = request.call_args_list[0][1]["data"]
        self.assertEqual(payload["locations"], [{"country": "RU", "limit": 1}, {"country": "DE", "limit": 1}])
        self.assertEqual(payload["measurementOptions"], {"protocol": "HTTPS", "request": {"method": "GET", "path": "/"}})

    @patch("monitor.urllib.request.build_opener")
    def test_quota_no_retry(self, opener):
        opener.return_value.open.side_effect = urllib.error.HTTPError(m.API, 429, "", {}, io.BytesIO())
        self.assertEqual(m.measure("api"), {"RU": m.problem("quota"), "DE": m.problem("quota")})
        self.assertEqual(opener.return_value.open.call_count, 1)

    @patch("monitor.request")
    def test_invalid_id_and_no_probes(self, request):
        for created, expected in (({"id": "../test"}, "invalid_id"), ({"id": "x", "probesCount": 0}, "no_probes")):
            request.return_value = (created, None)
            self.assertEqual(m.measure("api")["DE"], m.problem(expected))
        self.assertEqual(request.call_count, 2)


class Journal(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name)
        self.now = 1800000000
        for redirect in (contextlib.redirect_stdout, contextlib.redirect_stderr):
            stream = redirect(io.StringIO())
            stream.__enter__()
            self.addCleanup(stream.__exit__, None, None, None)

    @patch("monitor.collect", return_value=result())
    def test_same_minute_and_report(self, collect):
        self.assertEqual(m.report(self.path, self.now), 2)
        m.tick(self.path, self.now)
        m.tick(self.path, self.now + 1)
        self.assertEqual(collect.call_count, 1)
        self.assertEqual(m.report(self.path, self.now + 30), 0)
        self.assertEqual(m.report(self.path, self.now + 151), 2)
        m.store(self.path, dict(ts=self.now + 180, **result("http_error")))
        self.assertEqual(m.report(self.path, self.now + 181), 2)

    @patch("monitor.collect", return_value=result())
    def test_cooldown(self, collect):
        m.store(self.path, dict(ts=self.now, **{k: m.problem("quota") for k in m.KEYS}))
        self.assertEqual(m.tick(self.path, self.now + 60), 2)
        self.assertFalse(collect.called)
        self.assertEqual(m.tick(self.path, self.now + 120), 0)

    def test_bounded_retention(self):
        (self.path / "unrelated.jsonl").touch()
        for day in range(10):
            m.store(self.path, dict(ts=self.now + 86400 * day, **result()))
        self.assertEqual(len(m.journal_files(self.path)), 7)
        self.assertTrue((self.path / "unrelated.jsonl").exists())
        with patch("monitor.MAX_DAY", 5):
            with self.assertRaises(RuntimeError):
                m.store(self.path, dict(ts=self.now + 86400 * 10, **result()))


if __name__ == "__main__":
    unittest.main()

class ClientPath(unittest.TestCase):
    def test_only_accepts_catalog_on_the_browser_path(self):
        for body in ('<title>BeRanked</title>', 'null', '{}', '[]'):
            self.assertEqual(m.classify('client', complete(rawBody=body))['state'], 'content_error')
        check = complete(rawBody='{"usdFuel":[],"workshop":{"days":30}}', resolvedAddress="48.102.12.166")
        data = m.probe_result('client', {'result':check, 'probe':{'asn':24940}})
        self.assertEqual((data['state'], data['route'], data['target_match']), ('ok','ams',True))
        self.assertNotIn('48.102',str(data))

    def test_legacy_rows_are_not_lost_or_counted_as_client_checks(self):
        with tempfile.TemporaryDirectory() as d:
            now = 1797634321
            old = {k:v for k,v in result().items() if k in m.LEGACY}
            m.store(Path(d),dict(ts=now,**old))
            with patch.object(m,'collect',return_value=result()),contextlib.redirect_stdout(io.StringIO()):
                m.tick(Path(d),now+60)
                self.assertEqual(m.report(Path(d),now+61),0)
            rows = list(m.history(Path(d),now-1))
            self.assertEqual(len(rows),2)
            self.assertEqual(sum('client_DE' in r for r in rows),1)
