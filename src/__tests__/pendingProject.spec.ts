import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import urlFixtures from "./fixtures/behance-project-url.json";

const KEY = "beranked:pending-project:v1";
const URL_A = "https://www.behance.net/gallery/123456/My-Design-Case";
const URL_B = "https://www.behance.net/gallery/987654/Another-Project";
const TTL = 24 * 60 * 60 * 1000;
const now = Date.UTC(2026, 11, 8, 10);

async function service() {
  return import("../services/pendingProject");
}
function overrideStorage(overrides: Partial<Storage>) {
  const actual = window.sessionStorage;
  const replacement: Storage = {
    get length() {
      return actual.length;
    },
    clear: actual.clear.bind(actual),
    getItem: actual.getItem.bind(actual),
    setItem: actual.setItem.bind(actual),
    removeItem: actual.removeItem.bind(actual),
    key: actual.key.bind(actual),
    ...overrides,
  };
  vi.spyOn(window, "sessionStorage", "get").mockReturnValue(replacement);
  return { actual, replacement };
}
const denied = () => {
  throw new DOMException("Storage access denied", "SecurityError");
};

beforeEach(() => {
  vi.resetModules();
  window.sessionStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(now);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("Pending Behance link validation and storage", () => {
  it.each(urlFixtures)("matches the backend URL contract for $input", async ({ input, normalized }) => {
    const api = await service();
    expect(api.normalizeBehanceProjectUrl(input as string)).toBe(normalized);
  });

  it("normalizes the host and removes query/fragment while preserving the whole project path", async () => {
    const api = await service();
    expect(
      api.normalizeBehanceProjectUrl(
        " https://BEHANCE.net/gallery/123456/My-Design-Case?utm_source=private#token ",
      ),
    ).toBe(URL_A);
    expect(api.savePendingProject(`${URL_A}?email=private@example.com#otp`)).toEqual({
      saved: true,
      persisted: true,
    });
    expect(api.readPendingProject()).toEqual({
      url: URL_A,
      createdAt: now,
      expiresAt: now + TTL,
      accountId: null,
      draftId: expect.any(String),
    });
    expect(window.sessionStorage.getItem(KEY)).not.toMatch(/email|private|otp|utm/);
  });

  it.each([
    "",
    "http://www.behance.net/gallery/123456/My-Design-Case",
    "https://behance.net.evil.example/gallery/123456/Case",
    "https://example.com/?next=https://behance.net/gallery/123456/Case",
    "https://user:password@behance.net/gallery/123456/Case",
    "https://behance.net:8443/gallery/123456/Case",
    "https://behance.net/gallery/0/Case",
    "https://behance.net/gallery/123456fake/Case",
    "https://behance.net/not-gallery/123456/Case",
    "https://behance.net/gallery/123456/../../settings",
    `https://behance.net/gallery/123456/${"a".repeat(2048)}`,
  ])("rejects an invalid or oversized link without losing an existing draft: %s", async (input) => {
    const api = await service();
    api.savePendingProject(URL_A);
    const before = api.readPendingProject();
    expect(api.normalizeBehanceProjectUrl(input)).toBeNull();
    expect(api.savePendingProject(input)).toEqual({ saved: false, persisted: false });
    expect(api.readPendingProject()).toEqual(before);
  });

  it("enforces the cap after canonical-host expansion too", async () => {
    const api = await service();
    const prefix = "https://behance.net/gallery/123456/";
    const input = prefix + "a".repeat(2048 - prefix.length);
    expect(input).toHaveLength(2048);
    expect(api.normalizeBehanceProjectUrl(input)).toBeNull();
  });

  it("caps the canonical URL after Unicode pathname encoding", async () => {
    const api = await service();
    const input = `https://behance.net/gallery/123456/${"я".repeat(500)}`;
    expect(input.length).toBeLessThan(2048);
    expect(api.normalizeBehanceProjectUrl(input)).toBeNull();
  });

  it("round-trips an unbound draft across document reload without refreshing its expiry", async () => {
    const first = await service();
    first.savePendingProject(URL_A);
    const snapshot = first.readPendingProject();
    vi.setSystemTime(now + 4 * 60 * 60 * 1000);
    vi.resetModules();
    const reloaded = await service();
    expect(reloaded.readPendingProject()).toEqual(snapshot);
    expect(reloaded.isPendingProjectPersisted()).toBe(true);
    reloaded.bindPendingProject("user-123");
    expect(reloaded.readPendingProject()).toEqual({ ...snapshot, accountId: "user-123" });
  });

  it("expires exactly after 24 hours and clears only its own storage key", async () => {
    const api = await service();
    window.sessionStorage.setItem("unrelated", "keep");
    api.savePendingProject(URL_A);
    vi.setSystemTime(now + TTL - 1);
    expect(api.readPendingProject()?.url).toBe(URL_A);
    vi.setSystemTime(now + TTL);
    expect(api.readPendingProject()).toBeNull();
    expect(window.sessionStorage.getItem(KEY)).toBeNull();
    expect(window.sessionStorage.getItem("unrelated")).toBe("keep");
  });

  it("never accesses localStorage and returns copies rather than a mutable cached snapshot", async () => {
    const getLocal = vi.spyOn(window, "localStorage", "get");
    const api = await service();
    api.savePendingProject(URL_A);
    const returned = api.readPendingProject() as { url: string };
    returned.url = URL_B;
    expect(api.readPendingProject()?.url).toBe(URL_A);
    api.bindPendingProject("account-a");
    api.clearPendingProject();
    expect(getLocal).not.toHaveBeenCalled();
  });

  it.each([
    ["broken JSON", "{"],
    ["unsupported version", { version: 2 }],
    ["URL with sensitive query", { url: `${URL_A}?email=private` }],
    ["noncanonical host", { url: URL_A.replace("www.", "") }],
    ["invalid account ID", { accountId: "private@example.com" }],
    ["extra data", { email: "private@example.com" }],
    ["future creation", { createdAt: now + 1, expiresAt: now + 1 + TTL }],
    ["negative creation", { createdAt: -1, expiresAt: TTL - 1 }],
    ["wrong TTL", { expiresAt: now + TTL + 1 }],
    ["unsafe creation", { createdAt: Number.MAX_SAFE_INTEGER + 1 }],
    ["invalid generation", { draftId: "url?secret" }],
    ["missing generation", { draftId: undefined }],
    ["oversized serialized data", "x".repeat(4097)],
  ])("removes a corrupt record: %s", async (_label, corruption) => {
    const api = await service();
    api.savePendingProject(URL_A);
    const good = JSON.parse(window.sessionStorage.getItem(KEY)!);
    window.sessionStorage.setItem(
      KEY,
      typeof corruption === "string" ? corruption : JSON.stringify({ ...good, ...corruption }),
    );
    expect(api.readPendingProject()).toBeNull();
    expect(api.isPendingProjectPersisted()).toBe(false);
    expect(window.sessionStorage.getItem(KEY)).toBeNull();
  });

  it("is SSR safe without retaining browser drafts in server memory", async () => {
    vi.stubGlobal("window", undefined);
    const api = await service();
    expect(api.normalizeBehanceProjectUrl(URL_A)).toBe(URL_A);
    expect(api.savePendingProject(URL_A)).toEqual({ saved: false, persisted: false });
    expect(api.readPendingProject()).toBeNull();
    expect(api.isPendingProjectPersisted()).toBe(false);
    api.bindPendingProject("account-a");
    api.clearPendingProjectOnAccountChange("account-a");
    api.clearPendingProject();
    expect(api.getPendingProjectForAccount("account-a")).toBeNull();
    expect(api.clearPendingProjectIfMatches(URL_A, "account-a", "generation")).toBe(false);
  });
});

describe("Pending project account isolation", () => {
  it("binds only after explicit own authentication and never gives an unbound draft to any account", async () => {
    const api = await service();
    api.savePendingProject(URL_A);
    expect(api.getPendingProjectForAccount("account-a")).toBeNull();
    expect(api.getPendingProjectForAccount("account-b")).toBeNull();
    const before = api.readPendingProject();
    api.bindPendingProject("account-a");
    expect(api.getPendingProjectForAccount("account-a")).toBe(URL_A);
    expect(api.getPendingProjectForAccount("account-b")).toBeNull();
    api.bindPendingProject("account-a");
    expect(api.readPendingProject()).toEqual({ ...before, accountId: "account-a" });
    api.bindPendingProject("account-b");
    expect(api.readPendingProject()).toBeNull();
  });

  it.each(["", "email@example.com", "has space", "a".repeat(129)])("rejects non-server account identifiers: %s", async (id) => {
    const api = await service();
    api.savePendingProject(URL_A);
    expect(api.getPendingProjectForAccount(id)).toBeNull();
    api.bindPendingProject(id);
    expect(api.readPendingProject()).toBeNull();
  });

  it.each([
    [null, null, true],
    [null, "account-a", false],
    ["account-a", null, false],
    ["account-a", "account-b", false],
    ["account-a", "account-a", true],
  ])("handles external account change %s → %s without rebinding", async (initial, next, preserved) => {
    const api = await service();
    api.savePendingProject(URL_A);
    if (initial) api.bindPendingProject(initial);
    api.clearPendingProjectOnAccountChange(next);
    expect(api.readPendingProject()?.url ?? null).toBe(preserved ? URL_A : null);
    if (preserved) expect(api.readPendingProject()?.accountId).toBe(initial);
  });

  it("a fresh save replaces previous ownership and gets a new identity even with identical URL and time", async () => {
    vi.spyOn(window.crypto, "randomUUID").mockReturnValue("00000000-0000-4000-8000-000000000001");
    const api = await service();
    api.savePendingProject(URL_A);
    api.bindPendingProject("account-a");
    const first = api.readPendingProject()!;
    api.savePendingProject(URL_A);
    expect(api.readPendingProject()?.accountId).toBeNull();
    api.bindPendingProject("account-a");
    expect(api.readPendingProject()?.draftId).not.toBe(first.draftId);
    expect(api.clearPendingProjectIfMatches(URL_A, "account-a", first.draftId)).toBe(false);
    expect(api.getPendingProjectForAccount("account-a")).toBe(URL_A);
  });

  it("clears only a matching successful import's captured URL, owner and generation", async () => {
    const api = await service();
    api.savePendingProject(URL_A);
    api.bindPendingProject("account-a");
    const captured = api.readPendingProject()!;
    expect(api.clearPendingProjectIfMatches(URL_A, "account-a", undefined)).toBe(false);
    expect(api.clearPendingProjectIfMatches(URL_A, "account-b", captured.draftId)).toBe(false);
    expect(api.clearPendingProjectIfMatches(URL_B, "account-a", captured.draftId)).toBe(false);
    expect(api.readPendingProject()).toEqual(captured);
    expect(api.clearPendingProjectIfMatches(`${URL_A}?stripped=yes`, "account-a", captured.draftId)).toBe(true);
    expect(api.readPendingProject()).toBeNull();
  });

  it("does not clear a newer different draft when a previous import finishes", async () => {
    const api = await service();
    api.savePendingProject(URL_A);
    api.bindPendingProject("account-a");
    const captured = api.readPendingProject()!;
    api.savePendingProject(URL_B);
    api.bindPendingProject("account-a");
    expect(api.clearPendingProjectIfMatches(URL_A, "account-a", captured.draftId)).toBe(false);
    expect(api.getPendingProjectForAccount("account-a")).toBe(URL_B);
  });
});

describe("Storage-denied pending project fallback", () => {
  it("keeps the current SPA usable when the storage getter is denied, but cannot survive reload", async () => {
    vi.spyOn(window, "sessionStorage", "get").mockImplementation(denied);
    const api = await service();
    expect(api.savePendingProject(URL_A)).toEqual({ saved: true, persisted: false });
    expect(api.readPendingProject()?.url).toBe(URL_A);
    expect(api.isPendingProjectPersisted()).toBe(false);
    api.bindPendingProject("user-123");
    expect(api.getPendingProjectForAccount("user-123")).toBe(URL_A);
    vi.resetModules();
    expect((await service()).readPendingProject()).toBeNull();
  });

  it("uses a nonsecret compare-token fallback when crypto is unavailable", async () => {
    vi.spyOn(window.crypto, "randomUUID").mockImplementation(denied);
    vi.spyOn(Math, "random").mockReturnValue(0);
    const api = await service();
    expect(api.savePendingProject(URL_A).saved).toBe(true);
    const first = api.readPendingProject()!;
    api.savePendingProject(URL_A);
    expect(api.readPendingProject()?.draftId).not.toBe(first.draftId);
  });

  it("a failed fresh write takes precedence over an old still-readable persisted URL", async () => {
    const api = await service();
    api.savePendingProject(URL_A);
    overrideStorage({ setItem: denied });
    expect(api.savePendingProject(URL_B)).toEqual({ saved: true, persisted: false });
    expect(api.readPendingProject()?.url).toBe(URL_B);
    expect(api.isPendingProjectPersisted()).toBe(false);
  });

  it("detects silent write failure and can persist the same in-memory intent when storage recovers at binding", async () => {
    const api = await service();
    const { replacement, actual } = overrideStorage({ setItem: () => undefined });
    expect(api.savePendingProject(URL_A)).toEqual({ saved: true, persisted: false });
    const snapshot = api.readPendingProject()!;
    replacement.setItem = actual.setItem.bind(actual);
    api.bindPendingProject("account-a");
    expect(api.isPendingProjectPersisted()).toBe(true);
    expect(api.readPendingProject()).toEqual({ ...snapshot, accountId: "account-a" });
  });

  it("retains a tombstone in this document if clearing is denied, so stale readable data cannot return", async () => {
    const api = await service();
    api.savePendingProject(URL_A);
    const { actual } = overrideStorage({ setItem: denied, removeItem: denied });
    api.clearPendingProject();
    expect(actual.getItem(KEY)).toContain(URL_A);
    expect(api.readPendingProject()).toBeNull();
    expect(api.isPendingProjectPersisted()).toBe(false);
  });

  it("uses a safe persistent null tombstone if removal fails but replacement works", async () => {
    const api = await service();
    api.savePendingProject(URL_A);
    const { actual } = overrideStorage({ removeItem: denied });
    api.clearPendingProject();
    expect(actual.getItem(KEY)).toBe("null");
    vi.resetModules();
    expect((await service()).readPendingProject()).toBeNull();
    expect(actual.getItem(KEY)).not.toContain(URL_A);
  });

  it("does not resurrect a URL after a silent no-op clear or replacement", async () => {
    const api = await service();
    api.savePendingProject(URL_A);
    overrideStorage({ removeItem: () => undefined, setItem: () => undefined });
    api.clearPendingProject();
    expect(api.readPendingProject()).toBeNull();
  });

  it("expires fallback memory and never restores a stale persisted predecessor", async () => {
    const api = await service();
    api.savePendingProject(URL_A);
    overrideStorage({ setItem: denied, removeItem: denied });
    api.savePendingProject(URL_B);
    vi.setSystemTime(now + TTL);
    expect(api.readPendingProject()).toBeNull();
    expect(api.getPendingProjectForAccount("account-a")).toBeNull();
  });
});
