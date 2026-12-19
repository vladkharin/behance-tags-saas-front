#!/usr/bin/env python3
"""Minute availability measurements via Globalping. No credentials or user input."""
import collections
import concurrent.futures
import datetime as dt
import fcntl
import gzip
import io
import ipaddress
import json
import math
import os
from pathlib import Path
import re
import sys
import time
import urllib.error
import urllib.request

API = "https://api.globalping.io/v1/measurements"
REGIONS = ("RU", "DE")
ROUTES = {ipaddress.ip_address("185.46.11.122"): "msk", ipaddress.ip_address("48.102.12.166"): "ams"}
TARGETS = {
    "web": ("beranked.domcraft.digital", "/"),
    "client": ("beranked.domcraft.digital", "/api/billing/availability"),
    "api": ("behance-api.domcraft.digital", "/health"),
}
LEGACY = ("web_RU", "web_DE", "api_RU", "api_DE")
KEYS = [target + "_" + country for target in TARGETS for country in REGIONS]
STATE = Path("/var/lib/beranked-external")
MAX_DAY = 4 * 1024 * 1024
MAX_REPLY = 512 * 1024
PROBE_TIMEOUT = 25


class ProviderError(Exception):
    """Only raise with a constant reason, never raw third-party data."""


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        raise ProviderError("redirect")


def request(url, data=None, etag=None):
    headers = {
        "User-Agent": "BeRanked-monitor/1.0 (+https://beranked.domcraft.digital/)",
        "Accept-Encoding": "gzip",
        "Accept": "application/json",
    }
    if etag:
        headers["If-None-Match"] = etag
    if data is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(data).encode()
    client = urllib.request.build_opener(NoRedirect)
    try:
        req = urllib.request.Request(url, data=data, headers=headers)
        with client.open(req, timeout=6) as response:
            raw = response.read(MAX_REPLY + 1)
            if len(raw) > MAX_REPLY:
                raise ProviderError("oversized")
            if response.headers.get("Content-Encoding") == "gzip":
                with gzip.GzipFile(fileobj=io.BytesIO(raw)) as stream:
                    raw = stream.read(MAX_REPLY + 1)
            if len(raw) > MAX_REPLY:
                raise ProviderError("oversized")
            return json.loads(raw), response.headers.get("ETag")
    except urllib.error.HTTPError as error:
        with error:
            if error.code == 304 and etag and data is None:
                return None, etag
            if error.code == 429:
                raise ProviderError("quota")
            if error.code == 422:
                raise ProviderError("no_probes")
            raise ProviderError("http_%d" % error.code)


def problem(reason):
    return {"state": "unknown", "why": reason}


def classify(target, result):
    if result.get("status") == "failed":
        source = result.get("failureSource")
        if source == "target":
            return {"state": "unreachable", "why": "target_or_path"}
        return problem("resolver" if source == "resolver" else "probe_failure")
    if result.get("status") != "finished":
        return problem("no_result")
    status = result.get("statusCode")
    times = result.get("timings")
    if type(status) is not int or not 100 <= status <= 599 or not isinstance(times, dict):
        return problem("invalid_result")
    out = {"http": status}
    for key in ("total", "dns", "tcp", "tls", "firstByte", "download"):
        ms = times.get(key)
        if type(ms) in (float, int) and 0 <= ms <= 120000:
            out[key] = round(ms)
    tls = result.get("tls") or {}
    if "total" not in out or type(tls.get("authorized")) is not bool:
        return problem("missing_data")
    if not tls["authorized"]:
        return dict(out, state="unreachable", why="certificate")
    if status != 200:
        return dict(out, state="http_error")
    body = result.get("rawBody")
    if target == "web":
        good = isinstance(body, str) and "BeRanked" in body
    elif target == "client":
        try:
            catalog = json.loads(body)
            good = isinstance(catalog.get("usdFuel"), list) and isinstance(catalog.get("workshop"), dict)
        except (AttributeError, TypeError, ValueError):
            good = False
    else:
        try:
            health = json.loads(body)
            good = (health["status"] == "ok" and health["services"]["database"] == "up"
                    and health["services"]["scanner"] == "up")
        except (TypeError, ValueError, KeyError):
            good = False
    if not good:
        return dict(out, state="content_error")
    return dict(out, state="ok")


def probe_result(target, row):
    result = row["result"]
    out = classify(target, result)
    asn = row["probe"].get("asn")
    if type(asn) is int and 0 < asn < 4294967295:
        out["asn"] = asn
    address = result.get("resolvedAddress")
    if isinstance(address, str):
        try:
            out["route"] = ROUTES.get(ipaddress.ip_address(address), "other")
            out["target_match"] = out["route"] != "other"
        except ValueError:
            pass  # A missing or invalid address is not evidence of a mismatch.
    if out.get("why") == "target_or_path":
        # Failed HTTP probes often have no structured error code. Keep only a
        # bounded, best-effort category. Never persist output, headers or IPs.
        raw = result.get("rawOutput")
        text = raw[:2048].lower() if isinstance(raw, str) else ""
        for category, pattern in (
            ("timeout", r"timed?\s*out|etimedout"),
            ("reset", r"econnreset|connection reset|socket hang up"),
            ("refused", r"econnrefused|connection refused"),
            ("unreachable", r"e(?:host|net)unreach|no route to host|network is unreachable"),
            ("dns", r"enotfound|eai_again|nxdomain|could not resolve"),
            ("tls", r"certificate|\b(?:tls|ssl)\b"),
        ):
            if re.search(pattern, text):
                out["failure"] = category
                break
    return out


def measure(target):
    host, path = TARGETS[target]
    payload = {
        "type": "http", "target": host, "timeout": PROBE_TIMEOUT,
        "locations": [{"country": country, "limit": 1} for country in REGIONS],
        "measurementOptions": {"protocol": "HTTPS", "request": {"method": "GET", "path": path}},
    }
    try:
        created, _ = request(API, data=payload)
        key = created.get("id")
        if not isinstance(key, str) or not re.fullmatch(r"[a-zA-Z0-9_-]{1,128}", key):
            raise ProviderError("invalid_id")
        if created.get("probesCount") == 0:
            raise ProviderError("no_probes")
        until = time.monotonic() + PROBE_TIMEOUT + 11
        etag = None
        delay = 1.0
        while time.monotonic() + delay <= until:
            time.sleep(delay)
            doc, etag = request(API + "/" + key, etag=etag)
            delay = 2.0
            if doc is None or doc["status"] == "in-progress":
                continue
            if doc["status"] != "finished" or doc["target"] != host or doc["type"] != "http":
                raise ProviderError("invalid_response")
            results = {}
            for row in doc["results"]:
                country = row["probe"]["country"]
                if country in REGIONS:
                    results[country] = probe_result(target, row)
            return {country: results.get(country, problem("missing_probe")) for country in REGIONS}
        reason = "provider_timeout"
    except ProviderError as error:
        reason = str(error)
    except (OSError, EOFError):
        reason = "provider_network"
    except (AttributeError, KeyError, TypeError, ValueError):
        reason = "provider_data"
    return {country: problem(reason) for country in REGIONS}


def collect():
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        results = list(pool.map(measure, TARGETS))
    return {name + "_" + country: row[country]
            for name, row in zip(TARGETS, results) for country in REGIONS}


def journal_files(folder):
    return sorted(p for p in folder.iterdir() if re.fullmatch(r"\d{4}-\d{2}-\d{2}\.jsonl", p.name))


def store(folder, row):
    today = dt.datetime.fromtimestamp(row["ts"], dt.timezone.utc).date()
    cutoff = (today - dt.timedelta(days=6)).isoformat()
    for path in journal_files(folder):
        if path.stem < cutoff:
            path.unlink()
    line = json.dumps(row, separators=(",", ":"), allow_nan=False).encode() + b"\n"
    with (folder / (today.isoformat() + ".jsonl")).open("ab") as stream:
        if stream.tell() + len(line) > MAX_DAY:
            raise RuntimeError("daily telemetry budget exceeded")
        stream.write(line)


def history(folder, since):
    for path in journal_files(folder):
        if path.stem < dt.datetime.fromtimestamp(since, dt.timezone.utc).date().isoformat():
            continue
        with path.open("rb") as stream:
            for line in stream:
                try:
                    row = json.loads(line)
                    if row["ts"] >= since and all(k in row for k in LEGACY):
                        yield row
                except (ValueError, KeyError, TypeError):
                    continue


def tick(folder, now):
    with (folder / "running.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        prev = list(history(folder, now - 120))
        if prev and prev[-1]["ts"] // 60 == now // 60:
            return
        if prev and any(prev[-1].get(k, {}).get("why") == "quota" for k in KEYS) and now-prev[-1]["ts"] < 100:
            # One cooling minute after a rate limit. Do not retry within a run.
            results = {k: problem("cooldown") for k in KEYS}
        else:
            results = collect()
        store(folder, dict(ts=now, **results))
        for name, item in results.items():
            previous = prev[-1].get(name, {}).get("state") if prev else None
            if item["state"] != previous:
                print(name, item["state"], item.get("why", ""), item.get("http", ""),
                      file=sys.stdout if item["state"] == "ok" else sys.stderr)
        if all(r["state"] == "unknown" for r in results.values()):
            return 2
    return 0


def network_summary(items):
    observed, failures = collections.Counter(), collections.Counter()
    causes = collections.defaultdict(collections.Counter)
    compared = mismatches = without_asn = 0
    for item in items:
        compared += type(item.get("target_match")) is bool
        mismatches += item.get("target_match") is False
        if item["state"] == "unknown":
            continue
        asn = item.get("asn")
        if asn is None:
            without_asn += item["state"] != "ok"
            continue
        observed[asn] += 1
        if item["state"] != "ok":
            failures[asn] += 1
            causes[asn][item.get("failure") or item.get("why") or item["state"]] += 1
    return {"failed_without_asn": without_asn, "address_compared": compared, "address_mismatches": mismatches,
            "top": [{"asn": asn, "failed": n, "measured": observed[asn], "causes": dict(causes[asn])}
                    for asn, n in failures.most_common(3)]}


def report(folder, now):
    rows = list(history(folder, now - 86400))
    if not rows:
        print("No samples for 24 hours")
        return 2
    latest = rows[-1]
    stale = now - latest["ts"] > 150
    print("Latest UTC", dt.datetime.fromtimestamp(latest["ts"], dt.timezone.utc).isoformat(),
          "stale" if stale else "fresh", "samples_24h", len(rows))
    for name in KEYS:
        samples = [r for r in rows if name in r]
        if not samples:
            continue
        counts = collections.Counter(r[name]["state"] for r in samples)
        values = sorted(r[name]["total"] for r in samples if r[name]["state"] == "ok")
        p95 = values[math.ceil(0.95 * len(values)) - 1] if values else None
        print(name, "latest", json.dumps(samples[-1][name]), "counts_24h", dict(counts), "p95_ok_ms", p95)
        print(name, "asn_24h", json.dumps(network_summary(r[name] for r in samples)))
    return 2 if stale or any(latest.get(k, {}).get("state") != "ok" for k in KEYS) else 0


if __name__ == "__main__":
    os.umask(0o077)
    if sys.argv[1:] == ["report"]:
        sys.exit(report(STATE, int(time.time())))
    if sys.argv[1:] == ["tick"]:
        sys.exit(tick(STATE, int(time.time())))
    if sys.argv[1:] == ["sample"]:
        print(json.dumps(collect()))
    else:
        sys.exit("Expected tick, report or sample")
