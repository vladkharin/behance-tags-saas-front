import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const { post } = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock("../api/axios", () => ({ default: { post } }));

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-12T23:59:00Z"));
  localStorage.clear();
  post.mockReset().mockResolvedValue({ data: { success: true } });
});
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

describe("Explicit report observations", () => {
  it("deduplicates within a UTC day but allows a later-day visible return in the same SPA", async () => {
    localStorage.setItem("token", "fixture-private-token");
    const { recordReportViewed } = await import("../services/productEvents");
    await recordReportViewed("project-a");
    await recordReportViewed("project-a");
    expect(post).toHaveBeenCalledExactlyOnceWith("/events/report-viewed", { projectId: "project-a" });
    vi.setSystemTime(new Date("2026-12-13T00:01:00Z"));
    expect(post).toHaveBeenCalledTimes(1); // No background midnight observation.
    await recordReportViewed("project-a");
    await recordReportViewed("project-a");
    expect(post).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(post.mock.calls)).not.toContain("fixture-private-token");
  });
  it("keeps projects and accounts independent and ignores a missing session", async () => {
    const { recordReportViewed } = await import("../services/productEvents");
    await recordReportViewed("project-a");
    expect(post).not.toHaveBeenCalled();
    localStorage.setItem("token", "fixture-account-a");
    await recordReportViewed("project-a");
    await recordReportViewed("project-b");
    localStorage.setItem("token", "fixture-account-b");
    await recordReportViewed("project-a");
    expect(post).toHaveBeenCalledTimes(3);
  });
  it("allows retry after a rejected request without rejecting the report caller", async () => {
    localStorage.setItem("token", "fixture-session");
    post.mockRejectedValueOnce(new Error("blocked"));
    const { recordReportViewed } = await import("../services/productEvents");
    await expect(recordReportViewed("project-a")).resolves.toBeUndefined();
    await recordReportViewed("project-a");
    expect(post).toHaveBeenCalledTimes(2);
  });
  it("keeps a denied storage API from breaking the report", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("denied"); });
    const { recordReportViewed } = await import("../services/productEvents");
    await expect(recordReportViewed("project-a")).resolves.toBeUndefined();
    expect(post).not.toHaveBeenCalled();
  });
});
