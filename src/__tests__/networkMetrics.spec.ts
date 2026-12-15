// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://beranked.domcraft.digital/"}
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AxiosError, type InternalAxiosRequestConfig } from "axios";
import api from "../api/axios";
import { beginRequest, finishRequest, startNetworkMonitoring } from "../services/networkMetrics";

const key = "beranked:network:v1";
const post = vi.fn();
let stop: (() => void) | undefined;
const sample = (url: string, status?: number, code?: string) => {
  const request = { url };
  beginRequest(request);
  finishRequest(request, status, code);
};
const sent = () => post.mock.calls.map(([, opts]) => opts.headers["X-BeRanked-Measure"] as string);
const queue = () => JSON.parse(sessionStorage.getItem(key)!).queue;
const setOnline = (value: boolean) => {
  Object.defineProperty(navigator, "onLine", { configurable: true, value });
};

describe("network diagnostics", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    setOnline(true);
    post.mockReset().mockResolvedValue({ status: 204 });
    vi.stubGlobal("fetch", post);
    stop = startNetworkMonitoring(() => true);
  });
  afterEach(() => {
    stop?.();
    setOnline(true);
    vi.unstubAllGlobals();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("measures a real interceptor run without copying a token, project, query, URL or payload", async () => {
    localStorage.setItem("token", "do-not-export");
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      expect(config.timeout).toBe(60_000);
      throw new AxiosError("secret", "ECONNABORTED", config);
    });
    await expect(api.post("/scraper/private-id/analyze?hidden=yes", { tags: ["sensitive"] }, { adapter }))
      .rejects.toThrow("secret");
    expect(adapter).toHaveBeenCalledTimes(1);
    expect(sent()[0]).toMatch(/^v1\.qa\.[0-9a-f]{16}\.[0-9a-f]{16}\.scan\.timeout\.\d+$/);
    expect(post).toHaveBeenCalledWith("/_br/net", expect.objectContaining({
      credentials: "omit", mode: "same-origin", referrerPolicy: "origin",
    }));
    expect(JSON.stringify(post.mock.calls)).not.toMatch(/secret|sensitive|private-id|hidden|do-not-export/);
  });

  it("applies finite timeouts without overwriting an explicit limit", async () => {
    for (const [url, method, timeout, intended] of [
      ["/scraper/projects", "get", undefined, 45_000],
      ["/events/visit", "post", undefined, 45_000],
      ["/billing/create-payment", "post", undefined, 60_000],
      ["/auth/me", "get", 2345, 2345],
    ] as const) {
      await api.request({ method, url, timeout, adapter: async config => {
        expect(config.timeout).toBe(intended);
        return { config, status: 200, statusText: "OK", data: {}, headers: {} };
      } });
    }
    expect(sent().map(s => s.split(".")[4])).toEqual(["projects", "events", "billing", "session"]);
  });

  it("stores an offline sample for reload, then resumes without repeating the original action", async () => {
    setOnline(false);
    sample("/auth/register", undefined, "ERR_NETWORK");
    expect(queue()).toHaveLength(1);
    expect(post).not.toHaveBeenCalled();
    stop?.();
    stop = startNetworkMonitoring(() => false);
    setOnline(true);
    window.dispatchEvent(new Event("online"));
    await vi.waitFor(() => expect(queue()).toHaveLength(0));
    expect(sent()[0]).toMatch(/^v1\.qa\..*\.register\.offline\./);
    sample("/auth/login", 403);
    expect(sent()[1]).toMatch(/^v1\.live\..*\.login\.rejected\./);
  });

  it("distinguishes server errors, connection failures and slow calls from routine duplicate polling", async () => {
    const clock = vi.spyOn(performance, "now").mockReturnValue(0);
    sample("/scraper/projects", 200);
    sample("/scraper/projects", 200);
    sample("/scraper/projects", 503);
    sample("/scraper/projects", undefined, "ERR_NETWORK");
    sample("/scraper/projects", undefined, "ERR_CANCELED");
    const request = { url: "/scraper/projects" };
    beginRequest(request);
    clock.mockReturnValue(38000);
    finishRequest(request, 200);
    clock.mockRestore();
    await vi.waitFor(() => expect(sent()).toHaveLength(4));
    expect(sent().map(s => s.split(".").slice(5).join("."))).toEqual(["ok.0", "server.0", "network.0", "ok.38000"]);
  });

  it("bounds and expires the offline queue and rotates the tab ID", () => {
    vi.useFakeTimers();
    setOnline(false);
    for (let n = 0; n < 28; n++) {
      vi.advanceTimersByTime(31000);
      sample("/events/visit", 200);
    }
    expect(queue()).toHaveLength(24);
    const id = queue()[0].record.split(".")[2];
    vi.advanceTimersByTime(31 * 60000);
    stop?.();
    stop = startNetworkMonitoring(() => true);
    expect(queue()).toHaveLength(0);
    sample("/auth/me", 200);
    expect(queue()[0].record.split(".")[2]).not.toBe(id);
  });

  it("never relays arbitrary content restored from storage", () => {
    stop?.();
    sessionStorage.setItem(key, JSON.stringify({
      session: "0123456789abcdef", since: Date.now(),
      queue: [{ record: "v1.qa.1234567812345678.1234567812345678.secret.ok.1", at: Date.now() }],
    }));
    stop = startNetworkMonitoring(() => false);
    expect(post).not.toHaveBeenCalled();
    expect(queue()).toHaveLength(0);
  });

  it("retries only the observation if the collector is unreachable", async () => {
    post.mockRejectedValueOnce(new Error("offline"));
    sample("/auth/me", undefined, "ETIMEDOUT");
    await Promise.resolve();
    expect(queue()).toHaveLength(1);
    window.dispatchEvent(new Event("online"));
    await vi.waitFor(() => expect(queue()).toHaveLength(0));
    expect(sent()).toEqual([sent()[0], sent()[0]]);
  });

  it("respects global privacy control", () => {
    stop?.();
    Object.defineProperty(navigator, "globalPrivacyControl", { configurable: true, value: true });
    try {
      stop = startNetworkMonitoring(() => false);
      sample("/auth/me", 200);
      expect(post).not.toHaveBeenCalled();
    } finally { Reflect.deleteProperty(navigator, "globalPrivacyControl"); }
  });
});
