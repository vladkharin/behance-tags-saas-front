import type { AxiosRequestConfig } from "axios";

// The wire protocol deliberately has no URL, query, request body, user ID or free text.
const GROUP = /^(login|register|session|auth|projects|import|scan|demo|billing|events|admin|other)$/;
const RECORD = /^v1\.(qa|live)\.[0-9a-f]{16}\.[0-9a-f]{16}\.([a-z]+)\.(ok|timeout|offline|network|server|rejected)\.[0-9]{1,6}$/;
const STORE = "beranked:network:v1";
const SESSION_MS = 30 * 60_000;
const LIMIT = 24;
const pending = new WeakMap<object, { at: number; group: string; qa: boolean }>();
type Sample = { at: number; record: string };
type Outcome = "ok" | "timeout" | "network" | "offline" | "server" | "rejected";

function groupFor(url = "") {
  const path = url.split(/[?#]/, 1)[0];
  if (path === "/auth/login") return "login";
  if (path === "/auth/register") return "register";
  if (path === "/auth/me") return "session";
  if (path.startsWith("/auth/")) return "auth";
  if (path === "/scraper/demo") return "demo";
  if (path === "/scraper/import-case") return "import";
  if (path.startsWith("/scraper/")) return (path.endsWith("/analyze") || path.endsWith("/analyze-selected")) ? "scan" : "projects";
  if (path.startsWith("/billing/")) return "billing";
  if (path.startsWith("/events/")) return "events";
  if (path.startsWith("/admin/")) return "admin";
  return "other";
}

export function requestTimeout(config: AxiosRequestConfig): number {
  // A slow connection can still succeed after a 32-second handshake.
  // Leave additional room for operations that can commit on the server.
  return ["get", "head", "options"].includes(config.method?.toLowerCase() || "") ||
    groupFor(config.url) === "events" ? 45_000 : 60_000;
}

function nonce() {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, "0")).join("");
}

function validSample(item: Sample, now: number) {
  if (!item || !Number.isSafeInteger(item.at) || item.at > now || item.at <= now - SESSION_MS ||
      typeof item.record !== "string" || item.record.length > 90) return false;
  const match = RECORD.exec(item.record);
  return !!match && GROUP.test(match[2]) && match[0] === item.record;
}

function restore() {
  const now = Date.now();
  try {
    const raw = sessionStorage.getItem(STORE);
    const saved = raw && raw.length < 8192 ? JSON.parse(raw) : null;
    if (saved && /^[0-9a-f]{16}$/.test(saved.session) && typeof saved.session === "string" &&
        Number.isSafeInteger(saved.since) && saved.since <= now && saved.since > now - SESSION_MS &&
        Array.isArray(saved.queue)) {
      return { session: saved.session as string, since: saved.since as number,
        queue: (saved.queue as Sample[]).filter(s => validSample(s, now)).slice(-LIMIT) };
    }
  } catch { /* Optional, tab-scoped storage. */ }
  return { session: nonce(), since: now, queue: [] as Sample[] };
}

function createReporter(isInternal: () => boolean) {
  const state = restore();
  const recent = new Map<string, number>();
  let sending = false;
  let failures = 0;
  let retryAfter = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;

  function persist() {
    try { sessionStorage.setItem(STORE, JSON.stringify(state)); } catch { /* Memory only. */ }
  }

  async function flush() {
    if (disposed || sending || !state.queue.length || navigator.onLine === false || Date.now() < retryAfter) return;
    sending = true;
    try {
      while (state.queue.length && !disposed) {
        const sample = state.queue[0];
        if (!validSample(sample, Date.now())) { state.queue.shift(); persist(); continue; }
        const controller = new AbortController();
        const abort = setTimeout(() => controller.abort(), 8_000);
        try {
          const result = await fetch("/_br/net", {
            method: "POST", credentials: "omit", cache: "no-store", mode: "same-origin",
            referrerPolicy: "origin", redirect: "error", keepalive: true, signal: controller.signal,
            headers: { "X-BeRanked-Measure": sample.record },
          });
          if ([400, 403, 405, 413].includes(result.status)) {
            if (state.queue[0] === sample) state.queue.shift();
            persist();
            continue;
          }
          if (result.status !== 204) throw new Error("Unconfirmed delivery");
          failures = 0;
          if (state.queue[0] === sample) state.queue.shift();
          persist();
        } finally { clearTimeout(abort); }
      }
    } catch {
      // Only a measurement can be resent. Never retry the underlying API call.
      const delay = Math.min(300_000, 30_000 * 2 ** Math.min(failures++, 4));
      retryAfter = Date.now() + delay;
      if (!disposed && !timer) timer = setTimeout(() => {
        timer = undefined;
        void flush();
      }, delay + 100);
    } finally { sending = false; }
  }

  function resume() {
    if (timer) clearTimeout(timer);
    timer = undefined;
    retryAfter = 0;
    void flush();
  }
  window.addEventListener("online", resume);
  window.addEventListener("pageshow", resume);
  persist();
  void flush();
  return {
    isInternal,
    add(group: string, outcome: Outcome, duration: number, qa: boolean) {
      const now = Date.now();
      if (now < state.since || now - state.since >= SESSION_MS) {
        state.since = now;
        state.session = nonce();
        recent.clear();
      }
      const bucket = [qa, group, outcome, duration >= 5000].join(".");
      // Suppress frequent dashboard polls while keeping slow responses and failures distinct.
      const last = recent.get(bucket);
      if (last !== undefined && now - last < 30_000) { void flush(); return; }
      recent.set(bucket, now);
      const record = ["v1", qa ? "qa" : "live", state.session, nonce(), group, outcome,
        Math.min(999999, Math.max(0, Math.round(duration)))].join(".");
      const sample = { at: now, record };
      if (!validSample(sample, now)) return;
      if (state.queue.length >= LIMIT) state.queue.splice(sending ? 1 : 0, 1);
      state.queue.push(sample);
      persist();
      void flush();
    },
    dispose() {
      disposed = true;
      if (timer) clearTimeout(timer);
      window.removeEventListener("online", resume);
      window.removeEventListener("pageshow", resume);
    },
  };
}

let reporter: ReturnType<typeof createReporter> | undefined;

export function startNetworkMonitoring(internal: () => boolean) {
  try {
    if (typeof window === "undefined" || window.location.origin !== "https://beranked.domcraft.digital" ||
        (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return;
    reporter?.dispose();
    reporter = createReporter(internal);
    return () => { reporter?.dispose(); reporter = undefined; };
  } catch { /* Diagnostics cannot prevent startup. */ }
}

export function beginRequest(config: AxiosRequestConfig) {
  try {
    if (reporter) pending.set(config, {
      at: performance.now(), group: groupFor(config.url), qa: reporter.isInternal(),
    });
  } catch { /* Never block an API call. */ }
}

export function finishRequest(config?: AxiosRequestConfig, status?: number, code?: string) {
  try {
    if (!reporter || !config) return;
    const start = pending.get(config);
    pending.delete(config);
    if (!start || code === "ERR_CANCELED") return;
    let outcome: Outcome;
    if (status) outcome = status >= 500 ? "server" : status >= 400 ? "rejected" : "ok";
    else if (code === "ECONNABORTED" || code === "ETIMEDOUT") outcome = "timeout";
    else if (code === "ERR_NETWORK") outcome = navigator.onLine === false ? "offline" : "network";
    else return;
    reporter.add(start.group, outcome, performance.now() - start.at, start.qa || reporter.isInternal());
  } catch { /* Reporting cannot affect response handling, including 401. */ }
}
