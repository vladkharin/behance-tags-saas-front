import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { analyticsService } from '../services/analyticsService';
import api from '../api/axios';

vi.mock('../api/axios', () => ({
  default: {
    get: vi.fn(),
    getUri: vi.fn(({ url }) => url),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('analyticsService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getAnalytics calls /scraper/analytics', async () => {
    const mock = { user: { id: 'u1' }, tagsMatrix: [] };
    vi.mocked(api.get).mockResolvedValueOnce({ data: mock });

    const res = await analyticsService.getAnalytics();
    expect(api.get).toHaveBeenCalledWith('/scraper/analytics');
    expect(res).toEqual(mock);
  });

  it('getDashboardSummary calls /scraper/analytics/summary', async () => {
    const mock = { totalProjects: 2, totalViews: 500 };
    vi.mocked(api.get).mockResolvedValueOnce({ data: mock });

    const res = await analyticsService.getDashboardSummary();
    expect(api.get).toHaveBeenCalledWith('/scraper/analytics/summary');
    expect(res).toEqual(mock);
  });

  it('getProjectsOverview calls /scraper/projects/overview', async () => {
    const mock = [{ id: 'p1', title: 'Case 1' }];
    vi.mocked(api.get).mockResolvedValueOnce({ data: mock });

    const res = await analyticsService.getProjectsOverview();
    expect(api.get).toHaveBeenCalledWith('/scraper/projects/overview');
    expect(res).toEqual(mock);
  });

  it('importCase calls POST /scraper/import-case with url', async () => {
    const mock = { id: 'p1', title: 'Imported' };
    vi.mocked(api.post).mockResolvedValueOnce({ data: mock });

    const res = await analyticsService.importCase('https://behance.net/gallery/123/test');
    expect(api.post).toHaveBeenCalledWith('/scraper/import-case', {
      url: 'https://behance.net/gallery/123/test',
    });
    expect(res).toEqual(mock);
  });

  it('analyzeProject calls POST /scraper/:id/analyze with tags', async () => {
    const mock = { success: true, message: 'Queued' };
    vi.mocked(api.post).mockResolvedValueOnce({ data: mock });

    const res = await analyticsService.analyzeProject('p-1', ['design', 'ui']);
    expect(api.post).toHaveBeenCalledWith('/scraper/p-1/analyze', {
      tags: ['design', 'ui'],
    });
    expect(res).toEqual(mock);
  });

  it('getProjectHistory calls GET /scraper/:id/history and returns analytics map', async () => {
    const mock = { analytics: { design: [{ date: '2026-09-10', rank: 5 }] } };
    vi.mocked(api.get).mockResolvedValueOnce({ data: mock });

    const res = await analyticsService.getProjectHistory('p-1');
    expect(api.get).toHaveBeenCalledWith('/scraper/p-1/history');
    expect(res).toEqual(mock.analytics);
  });

  it('getUserProjects calls GET /scraper/projects', async () => {
    const mock = [{ id: 'p-1' }];
    vi.mocked(api.get).mockResolvedValueOnce({ data: mock });

    const res = await analyticsService.getUserProjects();
    expect(api.get).toHaveBeenCalledWith('/scraper/projects');
    expect(res).toEqual(mock);
  });

  it('deleteProject calls DELETE /scraper/projects/:id', async () => {
    const mock = { id: 'p-1' };
    vi.mocked(api.delete).mockResolvedValueOnce({ data: mock });

    const res = await analyticsService.deleteProject('p-1');
    expect(api.delete).toHaveBeenCalledWith('/scraper/projects/p-1');
    expect(res).toEqual(mock);
  });

  it('removeTagFromProject calls DELETE with encoded tag name', async () => {
    const mock = { success: true, message: 'Deleted' };
    vi.mocked(api.delete).mockResolvedValueOnce({ data: mock });

    const res = await analyticsService.removeTagFromProject('p-1', 'graphic design');
    expect(api.delete).toHaveBeenCalledWith('/scraper/projects/p-1/tags/graphic%20design');
    expect(res).toEqual(mock);
  });

  it('getProjectDetails calls GET /scraper/project/:id', async () => {
    const mock = { activeProject: { id: 'p-1' }, tagsMatrix: [] };
    vi.mocked(api.get).mockResolvedValueOnce({ data: mock });

    const res = await analyticsService.getProjectDetails('p-1');
    expect(api.get).toHaveBeenCalledWith('/scraper/project/p-1');
    expect(res).toEqual(mock);
  });

  it('toggleTagOnChart calls PATCH /scraper/:id/tags/chart', async () => {
    vi.mocked(api.patch).mockResolvedValueOnce({ data: {} });

    await analyticsService.toggleTagOnChart('p-1', 'ui', true);
    expect(api.patch).toHaveBeenCalledWith('/scraper/p-1/tags/chart', {
      tagName: 'ui',
      state: true,
    });
  });

  it('toggleAllTagsOnChart calls PATCH /scraper/projects/:id/tags/chart/bulk', async () => {
    const mock = { count: 5 };
    vi.mocked(api.patch).mockResolvedValueOnce({ data: mock });

    const res = await analyticsService.toggleAllTagsOnChart('p-1', false);
    expect(api.patch).toHaveBeenCalledWith('/scraper/projects/p-1/tags/chart/bulk', {
      state: false,
    });
    expect(res).toEqual(mock);
  });

  it('toggleAutoUpdate calls PATCH /scraper/projects/:id/schedule', async () => {
    const mock = { id: 'p-1', isScheduled: true };
    vi.mocked(api.patch).mockResolvedValueOnce({ data: mock });

    const res = await analyticsService.toggleAutoUpdate('p-1', true);
    expect(api.patch).toHaveBeenCalledWith('/scraper/projects/p-1/schedule', {
      isScheduled: true,
    });
    expect(res).toEqual(mock);
  });

  describe("public Fuel availability", () => {
    afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
    it("retries one transient network failure, then accepts the freshly confirmed offer", async () => {
      const read = vi.fn().mockRejectedValueOnce(new TypeError("Failed to fetch"))
        .mockResolvedValueOnce(new Response(JSON.stringify({ usdFuel: ["FUEL_USD_4000"] })));
      vi.stubGlobal("fetch", read);
      await expect(analyticsService.getBillingAvailability()).resolves.toEqual({ usdFuel: ["FUEL_USD_4000"] });
      expect(read).toHaveBeenCalledTimes(2);
      expect(read.mock.calls[0][0]).toBe(read.mock.calls[1][0]);
    });
    it("limits both attempts to 8 and 12 seconds and schedules no further work", async () => {
      vi.useFakeTimers();
      const read = vi.fn((_url: string, { signal }: RequestInit) => new Promise((_resolve, reject) => {
        signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      }));
      vi.stubGlobal("fetch", read);
      const result = expect(analyticsService.getBillingAvailability()).rejects.toThrow("Cannot reach");
      await vi.advanceTimersByTimeAsync(7999);
      expect(read).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(read).toHaveBeenCalledTimes(2);
      expect(read.mock.calls[1][1].signal?.aborted).toBe(false);
      await vi.advanceTimersByTimeAsync(12_000);
      await result;
      await vi.advanceTimersByTimeAsync(30_000);
      expect(read).toHaveBeenCalledTimes(2);
      expect(vi.getTimerCount()).toBe(0);
    });
    it("never retries an empty catalogue or a malformed JSON response", async () => {
      const read = vi.fn().mockResolvedValueOnce(new Response('{"usdFuel":[]}'))
        .mockResolvedValueOnce(new Response("<html/>"));
      vi.stubGlobal("fetch", read);
      await expect(analyticsService.getBillingAvailability()).resolves.toEqual({ usdFuel: [] });
      expect(read).toHaveBeenCalledTimes(1);
      await expect(analyticsService.getBillingAvailability()).rejects.toThrow();
      expect(read).toHaveBeenCalledTimes(2);
    });
    it.each([
      [{ rub: 249, usd: 5, days: 30 }, { rub: 249, usd: 5, days: 30 }],
      [{ rub: "249", usd: 5, days: 30 }, { rub: null, usd: 5, days: 30 }],
      [{ rub: 249, usd: 4.99, days: 30 }, { rub: 249, usd: null, days: 30 }],
      [{ rub: 249, usd: 5, days: 31 }, undefined],
    ])("accepts only exact Workshop terms without changing Fuel %j", async (workshop, expected) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({
        usdFuel: ["FUEL_USD_2000"], workshop,
      }))));
      const offer = await analyticsService.getBillingAvailability();
      expect(offer.usdFuel).toEqual(["FUEL_USD_2000"]);
      expect(offer.workshop).toEqual(expected);
    });
    it("only accepts exact supported identifiers from a fresh public response", async () => {
      const read = vi.fn().mockResolvedValue(new Response(JSON.stringify({
        usdFuel: ["2000", "FUEL_USD_2000", "DAILY_FRESH", "FUEL_USD_4000", 4000, "FUEL_USD_500"],
      })));
      vi.stubGlobal("fetch", read);
      expect(await analyticsService.getBillingAvailability()).toEqual({ usdFuel: ["FUEL_USD_2000", "FUEL_USD_4000"] });
      expect(read).toHaveBeenCalledExactlyOnceWith("/billing/availability", expect.objectContaining({
        credentials: "omit", cache: "no-store",
      }));
      expect(read.mock.calls[0][1].headers).toBeUndefined();
    });
    it.each([
      [403, {}], [429, {}], [503, { usdFuel: ["FUEL_USD_2000"] }], [200, { usdFuel: "FUEL_USD_2000" }], [200, {}],
    ] as const)("fails closed on an invalid %i response", async (status, data) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(data), {status})));
      await expect(analyticsService.getBillingAvailability()).rejects.toThrow();
      expect(fetch).toHaveBeenCalledTimes(1);
    });
  });

  it('createPayment calls POST /billing/create-payment', async () => {
    const mock = { url: 'https://pay.url' };
    vi.mocked(api.post).mockResolvedValueOnce({ data: mock });

    const res = await analyticsService.createPayment({
      expectedUserId: 'owner-id',
      target: 'PRO_STREAM',
      type: 'PLAN',
      currency: 'RUB',
    });
    expect(api.post).toHaveBeenCalledWith('/billing/create-payment', {
      expectedUserId: 'owner-id',
      target: 'PRO_STREAM',
      type: 'PLAN',
      currency: 'RUB',
    });
    expect(res).toEqual(mock);
  });

  it('getDemoProject calls GET /scraper/demo', async () => {
    const mock = { id: 'demo-showcase-project' };
    vi.mocked(api.get).mockResolvedValueOnce({ data: mock });

    const res = await analyticsService.getDemoProject();
    expect(api.get).toHaveBeenCalledWith('/scraper/demo');
    expect(res).toEqual(mock);
  });
});
