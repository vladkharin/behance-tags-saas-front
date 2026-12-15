import contextlib
import gzip
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import network_report as nr


NOW = 1800000000
SID = "abc123def4567809"


def event(number=1, mode="live", sid=SID, group="login", outcome="ok", ms=42, **updates):
    return {"time": str(NOW - 1), "class": "browser", "status": "204",
            "metric": f"v1.{mode}.{sid}.{number:016x}.{group}.{outcome}.{ms}", **updates}


def timing(**updates):
    return {"time": str(NOW), "host": "behance-api.domcraft.digital", "area": "projects",
            "status": "200", "rt": "5.000", "uct": "0.001, - : 0.003", "uht": "-",
            "urt": "0.300, 0.001 : 1.700", **updates}


class StatsTests(unittest.TestCase):
    def test_sessions_dedup_and_network_errors(self):
        rows = [event(i, outcome=o, ms=ms) for i, (o, ms) in enumerate((
            ("ok", 0), ("timeout", 38000), ("offline", 1), ("network", 4999), ("ok", 5000)))]
        for sid, reason in (("0" * 16, "rejected"), ("1" * 16, "server"), ("2" * 16, "timeout")):
            rows.append(event(1, sid=sid, outcome=reason, ms=2))
        rows += [event(1, sid=SID.upper(), outcome="timeout", ms=38000), rows[0]]
        groups, sessions, affected = nr.client_stats(rows, "live")
        self.assertEqual((sessions, affected), (4, 2))
        login = groups["login"]
        self.assertEqual(login.counts, {"all": 8, "ok": 2, "timeout": 2, "offline": 1,
                                        "network": 1, "server": 1, "rejected": 1, "slow": 2})
        self.assertEqual(login.summary(), [2, 38000, 38000])

    def test_allowlists_and_qa_isolation(self):
        junk = [event(i, **{"class": value}) for i, value in enumerate(("unknown", "probe", None))]
        junk += [event(4, status="200"), event(5, group=SID), event(6, ms=1000000), event(7, ms=-1),
                 event(8, sid=SID + "0"), event(9, outcome="denied"), event(10, metric=[])]
        rows = junk + [event(0, mode="qa", group="billing", outcome="network"), event(0, group="scan")]
        for mode, group in (("qa", "billing"), ("live", "scan")):
            groups, sessions, affected = nr.client_stats(rows, mode)
            self.assertEqual((list(groups), sessions, affected), ([group], 1, int(mode == "qa")))

    def test_nearest_rank_per_group(self):
        rows = [event(i, group="auth", ms=i) for i in range(1, 21)] + [event(21, ms=999999)]
        groups, _, _ = nr.client_stats(rows, "live")
        self.assertEqual(groups["auth"].summary(), [10, 19, 20])
        self.assertEqual(groups["login"].summary(), [999999] * 3)

    def test_nginx_status_and_attempts(self):
        rows = [timing(status=code) for code in ("200", "499", "403", "502")]
        rows.extend([timing(rt="-"), timing(host=SID), timing(area=SID), timing(status="x"), timing(host=[])])
        groups = nr.server_stats(rows)
        self.assertEqual(list(groups), [("api", "projects")])
        stats = groups[("api", "projects")]
        self.assertEqual(stats.counts, {"all": 5, "2xx": 2, "4xx": 1, "499": 1, "5xx": 1,
                                        "slow": 4, "untimed": 1})
        self.assertEqual(stats.summary(), [5000] * 3)
        self.assertEqual([stats.percentile(95, f) for f in ("uct", "uht", "urt")], [4, "-", 2001])
        for bad in (None, "-", "- : -", -1, "bad", "inf", "0.2q", "NaN", "1.0,"):
            self.assertIsNone(nr.milliseconds(bad))


class LogsTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name)

    def write(self, name, rows):
        opener = gzip.open if name.endswith(".gz") else open
        with opener(self.path / ("beranked-" + name), "wt") as stream:
            for row in rows:
                print(json.dumps(row), file=stream)
            stream.write("{broken")

    def run_report(self, *args):
        out, err = io.StringIO(), io.StringIO()
        with patch("network_report.time.time", return_value=NOW), contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = nr.main(["--log-dir", str(self.path), *args])
        return code, out.getvalue(), err.getvalue()

    def test_rotated_and_time_filter(self):
        self.write("client.log", [event(), event(2, time=str(NOW + 1)), {}, ["bad"]])
        self.write("client.log.1", [event(), event(3, time=str(NOW - 3600))])
        self.write("client.log.2.gz", [event(4, time=str(NOW - 3600.01)), event(5, time=str(NOW - 200))])
        self.write("client.log.10.gz", [event(6, time=str(NOW - 90000))])
        self.write("timing.log.5.gz", [timing(host=SID), timing(area="health"), timing(time="nan")])
        code, out, err = self.run_report("--hours", "1")
        self.assertEqual((code, err), (0, ""))
        self.assertIn("Уникальных событий 3.", out)
        self.assertIn("api/health", out)
        self.assertNotIn(SID, out)
        self.assertNotIn("0000000000000001", out)
        self.assertIn("Уникальных событий 4.", self.run_report()[1])

    def test_qa_never_reads_server_timing_or_live(self):
        self.write("client.log", [event(), event(mode="qa", group="billing")])
        code, out, err = self.run_report("--qa")
        self.assertEqual((code, err), (0, ""))
        self.assertNotIn("login", out)
        self.assertIn("billing", out)
        self.assertNotIn("Nginx", out)
        self.assertNotIn(SID, out)

    def test_bad_gzip_and_missing_log(self):
        (self.path / "beranked-client.log.2.gz").write_bytes(b"bad")
        code, out, err = self.run_report()
        self.assertEqual(code, 2)
        self.assertIn("client", err)
        self.assertIn("timing", err)

    def test_invalid_hours(self):
        for hours in ("-1", "0", "nan", "inf", "1e310", "bad"):
            with self.assertRaises(SystemExit):
                self.run_report("--hours", hours)

    @patch("network_report.report")
    def test_default_folder(self, report):
        nr.main([])
        self.assertEqual(report.call_args[0][:3], (Path("/var/log/nginx/beranked"), 24, False))


if __name__ == "__main__":
    unittest.main()
