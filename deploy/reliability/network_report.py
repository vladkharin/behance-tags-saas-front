#!/usr/bin/env python3
"""Read only allowlisted, anonymized BeRanked timing fields. No external dependencies."""
import argparse
from collections import Counter, defaultdict
from datetime import datetime, timezone
import gzip
import json
import math
from pathlib import Path
import re
import sys
import time
import zlib


HOSTS = {"beranked.domcraft.digital": "web", "behance-api.domcraft.digital": "api"}
GROUPS = ("login", "register", "session", "auth", "projects", "import", "scan", "demo",
          "billing", "events", "admin", "other")
AREAS = frozenset(GROUPS + ("site", "assets", "health"))
NET_ERRORS = ("timeout", "offline", "network")
SLOW_MS = 5000
METRIC = re.compile(
    r"v1\.(qa|live)\.([a-fA-F0-9]{16})\.([a-fA-F0-9]{16})\.("
    + "|".join(GROUPS) + r")\.(ok|timeout|offline|network|server|rejected)\.([0-9]{1,6})"
)
SECONDS = re.compile(r"[0-9]{1,12}(?:\.[0-9]{1,9})?")


def positive_hours(value):
    hours = float(value)
    if not math.isfinite(hours * 3600) or hours <= 0:
        raise argparse.ArgumentTypeError("Укажите положительное число часов")
    return hours


def records(folder, label, since, until, warnings):
    """Read each rotation once, ignoring malformed and unfinished JSONL records."""
    name = "beranked-" + label + ".log"
    paths = [folder / name, folder / (name + ".1")]
    paths.extend(sorted(folder.glob(name + ".*.gz")))
    found = False
    for path in paths:
        opener = gzip.open if path.suffix == ".gz" else open
        try:
            with opener(path, "rb") as stream:
                found = True
                for line in stream:
                    try:
                        row = json.loads(line)
                    except (ValueError, RecursionError):
                        continue
                    if not isinstance(row, dict):
                        continue
                    stamp = row.get("time")
                    if isinstance(stamp, str) and SECONDS.fullmatch(stamp) and since <= float(stamp) <= until:
                        yield row
        except FileNotFoundError:
            continue
        except (OSError, EOFError, zlib.error):
            warnings.add("Не удалось полностью прочесть журнал " + label)
    if not found:
        warnings.add("Нет доступного журнала " + label)


def milliseconds(value):
    """Sum reported seconds across upstream attempts, omitting unavailable components."""
    if not isinstance(value, str) or not value:
        return None
    samples = []
    for item in re.split(r"[:,]", value):
        part = item.strip()
        if part == "-":
            continue
        if not SECONDS.fullmatch(part):
            return None
        samples.append(float(part))
    return round(math.fsum(samples) * 1000) if samples else None


class Stats:
    def __init__(self):
        self.counts = Counter()
        self.times = defaultdict(Counter)

    def add(self, status, ms):
        self.counts["all"] += 1
        self.counts[status] += 1
        if ms is not None:
            self.times["total"][ms] += 1
            if ms >= SLOW_MS:
                self.counts["slow"] += 1
        else:
            self.counts["untimed"] += 1

    def percentile(self, percent, key="total"):
        hist = self.times[key]
        threshold = (sum(hist.values()) * percent + 99) // 100
        seen = 0
        for ms in sorted(hist):
            seen += hist[ms]
            if seen >= threshold:
                return ms
        return "-"

    def summary(self):
        return [self.percentile(p) for p in (50, 95, 100)]


def client_stats(rows, mode):
    groups = defaultdict(Stats)
    sessions, bad_sessions, seen = set(), set(), set()
    for row in rows:
        metric = row.get("metric")
        if row.get("class") != "browser" or row.get("status") != "204" or not isinstance(metric, str):
            continue
        match = METRIC.fullmatch(metric)
        if not match or match[1] != mode:
            continue
        session, event, group, outcome, duration = match.groups()[1:]
        sid = session.lower()
        key = (sid, event.lower())
        if key in seen:
            continue
        seen.add(key)
        sessions.add(sid)
        if outcome in NET_ERRORS:
            bad_sessions.add(sid)
        groups[group].add(outcome, int(duration))
    return groups, len(sessions), len(bad_sessions)


def server_stats(rows):
    groups = defaultdict(Stats)
    for row in rows:
        host, area, status = (row.get(field) for field in ("host", "area", "status"))
        if not all(isinstance(value, str) for value in (host, area, status)):
            continue
        if host not in HOSTS or area not in AREAS or not re.fullmatch(r"[1-5][0-9]{2}", status):
            continue
        group = groups[(HOSTS[host], area)]
        code = "499" if status == "499" else status[0] + "xx"
        group.add(code, milliseconds(row.get("rt")))
        for key in ("uct", "uht", "urt"):
            value = milliseconds(row.get(key))
            if value is not None:
                group.times[key][value] += 1
    return groups


def line(label, *values):
    print(f"{label:<14}", " ".join(f"{value:>7}" for value in values))


def report(folder, hours, qa, now):
    since = now - hours * 3600
    warnings = set()
    mode = "qa" if qa else "live"
    groups, sessions, affected = client_stats(records(folder, "client", since, now, warnings), mode)
    end = datetime.fromtimestamp(now, timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    print(f"BeRanked  {mode.upper()}  {hours:g} ч до {end}  |  время в мс  |  медленно от 5 с")
    print(f"Сессии браузеров  всего {sessions}, с сетевыми ошибками {affected}. "
          f"Уникальных событий {sum(g.counts['all'] for g in groups.values())}.")
    if groups:
        line("Группа", "всего", "ok", "timeout", "offline", "network", "4xx", "5xx", ">=5с", "p50", "p95", "max")
        for group, stats in sorted(groups.items()):
            fields = ("all", "ok", *NET_ERRORS, "rejected", "server", "slow")
            line(group, *(stats.counts[key] for key in fields), *stats.summary())
    if not qa:
        timing = server_stats(records(folder, "timing", since, now, warnings))
        print("\nNginx  все запросы вместе, включая QA и роботов. "
              "499 вынесены из 4xx. Время запроса по rt.")
        if timing:
            print("Последние 3 столбца показывают p95 по сумме доступных попыток upstream на запрос.")
            line("Хост/группа", "всего", "4xx", "499", "5xx", ">=5с", "без rt", "p50", "p95", "max", "uct", "uht", "urt")
            for (host, area), stats in sorted(timing.items()):
                fields = ("all", "4xx", "499", "5xx", "slow", "untimed")
                line(host + "/" + area, *(stats.counts[key] for key in fields), *stats.summary(),
                     *(stats.percentile(95, key) for key in ("uct", "uht", "urt")))
        else:
            print("Нет данных за выбранный период.")
    for warning in sorted(warnings):
        print(warning, file=sys.stderr)
    return 2 if warnings else 0


def main(args=None):
    parser = argparse.ArgumentParser(description="Сводка клиентских и серверных задержек BeRanked")
    parser.add_argument("--hours", type=positive_hours, default=24, help="Окно наблюдения в часах, по умолчанию 24")
    parser.add_argument("--qa", action="store_true", help="Только клиентские события QA без общей статистики Nginx")
    parser.add_argument("--log-dir", type=Path, default=Path("/var/log/nginx/beranked"), help="Каталог журналов Nginx")
    opts = parser.parse_args(args)
    return report(opts.log_dir, opts.hours, opts.qa, time.time())


if __name__ == "__main__":
    sys.exit(main())
