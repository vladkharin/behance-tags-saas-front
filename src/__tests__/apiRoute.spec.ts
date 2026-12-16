// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://beranked.domcraft.digital/guides/demo?source=private"}
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const origin = "https://beranked.domcraft.digital";
const json = (value: unknown = {}) => new Response(JSON.stringify(value), {
  headers: { "Content-Type": "application/json" },
});

describe("production browser API routing", () => {
  const send = vi.fn();

  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("VITE_API_URL", "https://behance-api.domcraft.digital");
    vi.stubGlobal("fetch", send.mockReset());
    localStorage.setItem("token", "synthetic");
  });

  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("routes requests through /api with the document credential mode and no page queries", async () => {
    const { default: api } = await import("../api/axios");
    for (const [method, path] of [
      ["get", "/auth/me"],
      ["post", "/scraper/demo-id/analyze"],
      ["delete", "/scraper/projects/demo-id/tags/UI%2FUX"],
      ["patch", "/admin/users/id/plan"],
      ["post", "/events/visit?mode=description"],
      ["post", "/billing/create-payment"],
    ] as const) {
      send.mockResolvedValueOnce(json());
      await api.request({ method, url: path, data: method === "get" ? undefined : { check: true } });
      const [request, options] = send.mock.lastCall!;
      expect(request.url).toBe(origin + "/api" + path);
      expect(request.method).toBe(method.toUpperCase());
      expect(request.headers.get("authorization")).toBe("Bearer synthetic");
      expect(request.headers.get("user-agent")).toBeNull();
      expect(request.credentials).toBe("same-origin");
      expect(options).toMatchObject({
        redirect: "error", referrerPolicy: "origin", cache: "no-store", mode: "same-origin",
      });
      if (method !== "get") expect(await request.json()).toEqual({ check: true });
    }
    expect(send).toHaveBeenCalledTimes(6);
  });

  it("keeps the public Fuel check on the same origin outside the account interceptor", async () => {
    const { analyticsService } = await import("../services/analyticsService");
    send.mockResolvedValueOnce(json({ usdFuel: ["FUEL_USD_2000"] }));
    await expect(analyticsService.getBillingAvailability()).resolves.toEqual({ usdFuel: ["FUEL_USD_2000"] });
    expect(send).toHaveBeenCalledExactlyOnceWith(origin + "/api/billing/availability", expect.objectContaining({
      credentials: "same-origin", redirect: "manual", cache: "no-store", referrerPolicy: "origin",
    }));
    expect(send.mock.calls[0][1].headers).toBeUndefined();
  });

  it("never dispatches a token or request body outside the API", async () => {
    const { default: api } = await import("../api/axios");
    for (const url of ["https://example.test/other", "//example.test/path", "/\\example.test", "/%2e%2e/other"]) {
      await expect(api.post(url, { check: true })).rejects.toThrow("Invalid API destination");
    }
    await expect(api.get("/auth/me", { baseURL: "https://example.test" })).rejects.toThrow("Invalid API destination");
    expect(send).not.toHaveBeenCalled();
  });

  it("never retries a payment POST on network failure, redirect failure or a 200 HTML fallback", async () => {
    const { default: api } = await import("../api/axios");
    send.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(api.post("/billing/create-payment")).rejects.toMatchObject({ code: "ERR_NETWORK" });
    expect(send).toHaveBeenCalledTimes(1);
    send.mockResolvedValueOnce(new Response("<html/>", { headers: { "Content-Type": "text/html; charset=utf-8" } }));
    await expect(api.post("/billing/create-payment")).rejects.toMatchObject({ code: "ERR_NETWORK" });
    expect(send).toHaveBeenCalledTimes(2);
    expect(localStorage.getItem("token")).toBe("synthetic");
  });

  it("keeps dev access and explicit preview overrides outside the production browser", async () => {
    vi.stubGlobal("window", { location: new URL("http://localhost:5173") });
    vi.stubEnv("VITE_API_URL", "");
    const dev = (await import("../api/axios")).default;
    expect(dev.getUri({ url: "/auth/me" })).toBe("http://localhost:3000/auth/me");
    vi.resetModules();
    vi.stubGlobal("window", { location: new URL("https://preview.example.test") });
    vi.stubEnv("VITE_API_URL", "https://staging.example.test/custom");
    const preview = (await import("../api/axios")).default;
    expect(preview.getUri({ url: "/auth/me" })).toBe("https://staging.example.test/custom/auth/me");
    expect(send).not.toHaveBeenCalled();
  });

  it("retains the configured host in SSR with no browser", async () => {
    vi.stubGlobal("window", undefined);
    vi.stubEnv("VITE_API_URL", "https://staging.example.test/api");
    const { default: api } = await import("../api/axios");
    expect(api.getUri({ url: "/auth/me" })).toBe("https://staging.example.test/api/auth/me");
    expect(send).not.toHaveBeenCalled();
  });
});
