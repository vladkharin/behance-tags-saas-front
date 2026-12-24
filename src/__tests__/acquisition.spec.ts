import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  classifyAcquisition,
  publicAcquisitionPath,
} from "../services/sourceAttribution";
const { post } = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock("../api/axios", () => ({ default: { post } }));
const entryFields = { entryId: expect.any(String), entrySource: expect.any(String) };
const base = "https://beranked.domcraft.digital";
describe("direct rank campaign", () => {
  it.each([
    ["rank-behance", "https://beranked.domcraft.digital/?utm_source=behance&utm_medium=portfolio&utm_campaign=beranked-rank-01&utm_content=case"],
    ["rank-tg-01", "https://beranked.domcraft.digital/?utm_source=telegram&utm_medium=community&utm_campaign=beranked-rank-01&utm_content=ad01"],
    ["rank-tg-02", "https://beranked.domcraft.digital/?utm_source=telegram&utm_medium=community&utm_campaign=beranked-rank-01&utm_content=ad02"],
    ["rank-tg-03", "https://beranked.domcraft.digital/?utm_source=telegram&utm_medium=community&utm_campaign=beranked-rank-01&utm_content=ad03"],
    ["rank-tg-04", "https://beranked.domcraft.digital/?utm_source=telegram&utm_medium=community&utm_campaign=beranked-rank-01&utm_content=ad04"],
    ["rank-tg-05", "https://beranked.domcraft.digital/?utm_source=telegram&utm_medium=community&utm_campaign=beranked-rank-01&utm_content=ad05"],
  ])("separates the landing for %s", (source, url) => {
    expect(classifyAcquisition(url, "")).toBe(source);
    expect(classifyAcquisition(url + "&beranked_qa=1", "")).toBe(source);
    expect(classifyAcquisition(url + "&utm_content=case", "")).toBe("campaign");
    expect(classifyAcquisition(url.replace("/?", "/auth?"), "")).toBe("campaign");
    expect(classifyAcquisition(url.replace("utm_content=", "other="), "")).toBe("campaign");
    expect(classifyAcquisition(url.replace("rank-01", "rank-02"), "")).toBe("campaign");
  });
});

const dsgnersQuery = "?utm_source=dsgners&utm_medium=article&utm_campaign=behance-stats-20261210";
const diaryQuery = "?utm_source=dsgners&utm_medium=article&utm_campaign=behance-search-diary-20261212";
const controlSearchQuery = "?utm_source=dsgners&utm_medium=article&utm_campaign=behance-control-search-20261213";
const postingMarkers = [
  { source: "dsgners-case-presentation", campaign: "beranked-case-presentation-202612", path: "/demo" },
  { source: "dsgners-uiux-query-selection", campaign: "beranked-uiux-query-selection-202612", path: "/tags/ui-ux-design" },
  { source: "dsgners-coffee-tags", campaign: "beranked-coffee-tags-202612", path: "/behance-tag-generator" },
] as const;
const postingQuery = (campaign: string) => `?utm_source=dsgners&utm_medium=article&utm_campaign=${campaign}`;
const statsGuidePath = "/guides/statistika-behance-i-pozicii-po-tegam";
const tagGuidePath = "/guides/kak-pravilno-podbirat-tegi-na-behance";
const behanceQuery = "?utm_source=behance&utm_medium=portfolio&utm_campaign=beranked-uiux-20261210";
const dprofileQuery = "?utm_source=dprofile&utm_medium=portfolio&utm_campaign=beranked-uiux-20261211";
async function documentAt(path: string, referrer = "") {
  vi.resetModules();
  window.history.replaceState({}, "", path);
  vi.spyOn(document, "referrer", "get").mockReturnValue(referrer);
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  return import("../services/acquisition");
}
function storageWith(overrides: Partial<Storage>) {
  const actual = localStorage;
  vi.stubGlobal("localStorage", {
    get length() {
      return actual.length;
    },
    clear: actual.clear.bind(actual),
    getItem: actual.getItem.bind(actual),
    setItem: actual.setItem.bind(actual),
    removeItem: actual.removeItem.bind(actual),
    key: actual.key.bind(actual),
    ...overrides,
  });
}
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  post.mockReset().mockResolvedValue({ data: { success: true } });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.replaceState({}, "", "/");
});

describe("Source classification without service-subdomain inflation", () => {
  it.each([
    ["dsgners", "article", "dsgners-schedule"],
    ["dsgners", "article", "dsgners-slot"],
    ["dprofile", "portfolio", "dprofile-slot"],
    ["behance", "portfolio", "behance-slot"],
  ])("retains the exact %s publication across tool visits without saving raw parameters", async (platform, medium, source) => {
    const schedule = source === "dsgners-schedule";
    const path = schedule ? "/behance-description-generator" : "/behance-title-generator";
    const campaign = schedule ? "beranked-schedule-p06-202612" : "beranked-slot-p05-202612";
    const query = `utm_source=${platform}&utm_medium=${medium}&utm_campaign=${campaign}`;
    const url = `${base}${path}?`;
    expect(classifyAcquisition(url + query, "")).toBe(source);
    for (const invalid of [
      query.replace(platform, platform.toUpperCase()), query.replace(medium, "other"),
      query.replace(campaign, campaign + "-other"), query.replace("utm_campaign=" + campaign, ""),
      query + "&utm_campaign=" + campaign, query + "&utm_medium=" + medium, query + "&utm_source=" + platform,
    ]) expect(classifyAcquisition(url + invalid, "https://www.google.com/")).toBe("campaign");
    expect(classifyAcquisition(base + "/plans?" + query, "")).toBe("campaign");
    const entry = await documentAt(path + "?" + query + "&private=secret", "https://www.google.com/");
    const first = entry.acquisition();
    expect(first).toMatchObject({ acquisitionSource: source, acquisitionLandingPath: path });
    const tool = await documentAt(path);
    expect(tool.acquisition()).toEqual(first);
    await tool.recordCaseToolAction(path, "generate", "custom");
    expect(post).toHaveBeenCalledWith("/events/case-tool?mode=custom", expect.objectContaining({ source, landingPath: path }));
    const signup = await documentAt("/auth");
    expect(signup.acquisition()).toEqual(first);
    expect(localStorage.getItem("beranked:acquisition:v2")).not.toMatch(/utm_|secret|p0[56]-202612/);
  });
  it.each([
    ["dsgners", "article", "dsgners-lookbook"],
    ["dprofile", "portfolio", "dprofile-lookbook"],
    ["behance", "portfolio", "behance-lookbook"],
    ["cyrillicdesign", "community", "cyrillicdesign-lookbook"],
  ])("retains the exact P04 %s publication across tool visits without saving raw parameters", async (platform, medium, source) => {
    const path = "/behance-tag-generator";
    const campaign = "beranked-lookbook-p04-202612";
    const query = `utm_source=${platform}&utm_medium=${medium}&utm_campaign=${campaign}`;
    const url = `${base}${path}?`;
    expect(classifyAcquisition(url + query, "")).toBe(source);
    for (const invalid of [
      query.replace(platform, platform.toUpperCase()), query.replace(medium, "other"),
      query.replace(campaign, campaign + "-other"), query.replace("utm_campaign=" + campaign, ""),
      query + "&utm_campaign=" + campaign, query + "&utm_medium=" + medium, query + "&utm_source=" + platform,
    ]) expect(classifyAcquisition(url + invalid, "https://www.google.com/")).toBe("campaign");
    const entry = await documentAt(path + "?" + query + "&private=secret", "https://www.google.com/");
    const first = entry.acquisition();
    expect(first).toMatchObject({ acquisitionSource: source, acquisitionLandingPath: path });
    const tool = await documentAt("/behance-title-generator");
    expect(tool.acquisition()).toEqual(first);
    await tool.recordCaseToolAction(tool.CASE_TOOL_PATH, "generate", "custom");
    expect(post).toHaveBeenCalledWith("/events/case-tool?mode=custom", expect.objectContaining({ source, landingPath: path }));
    expect(localStorage.getItem("beranked:acquisition:v2")).not.toMatch(/utm_|secret|p04-202612/);
  });
  it.each(postingMarkers)("keeps the exact $source publication distinct, with or without a referrer", ({ source, campaign, path }) => {
    expect(classifyAcquisition(`${base}${path}${postingQuery(campaign)}`, "")).toBe(source);
    expect(classifyAcquisition(`${base}${path}?utm_campaign=${campaign}&utm_medium=article&utm_source=dsgners`, "https://www.google.com/")).toBe(source);
    expect(classifyAcquisition(`${base}${path}`, "https://dsgners.ru/fixture")).toBe("referral");
  });
  it.each(postingMarkers)("does not classify partial, decorated, wrong-case or duplicated $source markers as that publication", ({ campaign, path }) => {
    const query = postingQuery(campaign);
    for (const candidate of [
      "?utm_source=dsgners&utm_medium=article",
      `?utm_source=dsgners&utm_campaign=${campaign}`,
      `?utm_medium=article&utm_campaign=${campaign}`,
      query.replace("utm_source=dsgners", "utm_source=Dsgners"),
      query.replace("utm_medium=article", "utm_medium=Article"),
      query.replace("utm_medium=article", "utm_medium=portfolio"),
      query.replace(campaign, campaign.toUpperCase()),
      query.replace(campaign, `prefix-${campaign}`),
      query.replace(campaign, `${campaign}-suffix`),
      `${query}&utm_source=dsgners`,
      `${query}&utm_medium=article`,
      `${query}&utm_campaign=${campaign}`,
    ]) expect(classifyAcquisition(`${base}${path}${candidate}`, "https://www.google.com/")).toBe("campaign");
  });
  it("recognizes only the fixed Dprofile case marker, including with a missing referrer", () => {
    expect(classifyAcquisition(`${base}/demo${dprofileQuery}`, "")).toBe("dprofile");
    expect(classifyAcquisition(`${base}/demo?utm_campaign=beranked-uiux-20261211&utm_medium=portfolio&utm_source=dprofile`, "https://www.google.com/")).toBe("dprofile");
    expect(classifyAcquisition(`${base}/demo`, "https://dprofile.ru/fixture")).toBe("referral");
  });
  it.each([
    "?utm_source=dprofile",
    "?utm_source=dprofile&utm_medium=portfolio",
    "?utm_medium=portfolio&utm_campaign=beranked-uiux-20261211",
    "?utm_source=dprofile&utm_medium=article&utm_campaign=beranked-uiux-20261211",
    "?utm_source=dprofile&utm_medium=portfolio&utm_campaign=beranked-uiux-20261210",
    dprofileQuery.replace("utm_source=dprofile", "utm_source=Dprofile"),
    `${dprofileQuery}&utm_source=dprofile`,
    `${dprofileQuery}&utm_source=behance`,
    `${dprofileQuery}&utm_medium=portfolio`,
    `${dprofileQuery}&utm_medium=article`,
    `${dprofileQuery}&utm_campaign=beranked-uiux-20261211`,
    `${dprofileQuery}&utm_campaign=another-case`,
  ])("keeps incomplete, repeated or unrelated Dprofile markers as generic campaigns: %s", query => {
    expect(classifyAcquisition(`${base}/demo${query}`, "https://www.google.com/")).toBe("campaign");
  });

  it("recognizes only the fixed Behance case marker, independent of referrer availability", () => {
    expect(classifyAcquisition(`${base}/demo${behanceQuery}`, "")).toBe("behance");
    expect(classifyAcquisition(`${base}/demo?utm_campaign=beranked-uiux-20261210&utm_medium=portfolio&utm_source=behance`, "https://www.google.com/")).toBe("behance");
    expect(classifyAcquisition(`${base}/demo`, "https://www.behance.net/gallery/123/Fixture")).toBe("referral");
  });
  it.each([
    "?utm_source=behance",
    "?utm_source=behance&utm_medium=portfolio",
    "?utm_medium=portfolio&utm_campaign=beranked-uiux-20261210",
    "?utm_source=behance&utm_medium=article&utm_campaign=beranked-uiux-20261210",
    "?utm_source=behance&utm_medium=portfolio&utm_campaign=another-case",
    behanceQuery.replace("utm_source=behance", "utm_source=Behance"),
    `${behanceQuery}&utm_source=behance`,
    `${behanceQuery}&utm_source=dsgners`,
    `${behanceQuery}&utm_medium=portfolio`,
    `${behanceQuery}&utm_medium=article`,
    `${behanceQuery}&utm_campaign=beranked-uiux-20261210`,
    `${behanceQuery}&utm_campaign=another-case`,
  ])("keeps partial, repeated or unrelated Behance markers as generic campaigns: %s", query => {
    expect(classifyAcquisition(`${base}/demo${query}`, "https://www.google.com/")).toBe("campaign");
  });
  it("recognizes the exact Dsgners article marker even without a referrer", () => {
    expect(classifyAcquisition(`${base}/demo${dsgnersQuery}`, "")).toBe("dsgners");
  });
  it("recognizes the separate search diary marker on the stats guide without needing a referrer", () => {
    expect(classifyAcquisition(`${base}${statsGuidePath}${diaryQuery}`, "")).toBe("dsgners");
    expect(classifyAcquisition(`${base}${statsGuidePath}?utm_campaign=behance-search-diary-20261212&utm_medium=article&utm_source=dsgners`, "https://www.google.com/")).toBe("dsgners");
    expect(classifyAcquisition(`${base}${statsGuidePath}`, "https://dsgners.ru/fixture")).toBe("referral");
  });
  it.each([
    `/demo${controlSearchQuery}`,
    `${tagGuidePath}${controlSearchQuery}#rank-check-journal`,
  ])("recognizes the published control-search link as Dsgners without a referrer: %s", path => {
    expect(classifyAcquisition(`${base}${path}`, "")).toBe("dsgners");
  });
  it.each([
    controlSearchQuery.replace("utm_medium=article", "utm_medium=portfolio"),
    controlSearchQuery.replace("behance-control-search-20261213", "behance-control-search-20261214"),
    `${controlSearchQuery}&utm_campaign=behance-control-search-20261213`,
  ])("keeps unrelated or ambiguous control-search markers as generic campaigns: %s", query => {
    expect(classifyAcquisition(`${base}/demo${query}`, "https://www.google.com/")).toBe("campaign");
  });
  it.each([
    "?utm_source=dsgners&utm_campaign=behance-search-diary-20261212",
    diaryQuery.replace("utm_medium=article", "utm_medium=portfolio"),
    diaryQuery.replace("utm_source=dsgners", "utm_source=Dsgners"),
    diaryQuery.replace("behance-search-diary-20261212", "behance-search-diary-20261213"),
    `${diaryQuery}&utm_source=dsgners`,
    `${diaryQuery}&utm_medium=article`,
    `${diaryQuery}&utm_campaign=behance-search-diary-20261212`,
    `${diaryQuery}&utm_campaign=behance-stats-20261210`,
  ])("does not grant the diary source to incomplete or ambiguous markers: %s", query => {
    expect(classifyAcquisition(`${base}${statsGuidePath}${query}`, "https://www.google.com/")).toBe("campaign");
  });
  it.each([
    "?utm_source=dsgners",
    "?utm_source=dsgners&utm_medium=article&utm_campaign=another-article",
    `${dsgnersQuery}&utm_source=another-site`,
    `${dsgnersQuery}&utm_campaign=behance-stats-20261210`,
    dsgnersQuery.replace("dsgners", "Dsgners"),
  ])("does not mislabel a partial or ambiguous marker: %s", (query) => {
    expect(classifyAcquisition(`${base}/demo${query}`, "")).toBe("campaign");
  });
  it.each([
    ["https://www.google.com/", "google"],
    ["https://google.co.uk/search?q=design", "google"],
    ["https://ya.ru/", "yandex"],
    ["https://yandex.ru/search/?text=design", "yandex"],
    ["https://search.google.com/search-console", "referral"],
    ["https://mail.google.com/", "referral"],
    ["https://accounts.google.com/", "referral"],
    ["https://webmaster.yandex.ru/", "referral"],
    ["https://metrika.yandex.ru/", "referral"],
    ["https://mail.yandex.ru/", "referral"],
    ["https://passport.yandex.ru/", "referral"],
    ["https://www.google.com.evil.example/search", "referral"],
    ["https://google.evil/search", "referral"],
    [`${base}/guides/test`, "direct"],
    ["", "direct"],
  ])("classifies %s as %s", (from, expected) =>
    expect(classifyAcquisition(`${base}/guides/test`, from)).toBe(expected),
  );
  it.each([
    "?utm_source=google&utm_medium=organic",
    "?utm_medium=email&utm_source=google",
    "?gclid=private-click-id",
    "?yclid=private-click-id",
  ])("keeps campaign hints outside organic: %s", (query) => {
    expect(
      classifyAcquisition(
        `${base}/guides/test${query}`,
        "https://www.google.com/",
      ),
    ).toBe("campaign");
  });
  it("rejects private and malformed landing paths", () => {
    for (const path of [
      "/admin",
      "/privacy",
      "/guides/a?email=x",
      "/guides/a#token",
      "https://example.com/",
      "/guides/%2Fprivate",
      "/guides/@user",
    ])
      expect(publicAcquisitionPath(path)).toBeUndefined();
  });
});

describe("First-touch 30-day browser attribution", () => {
  it.each(postingMarkers)("persists $source through documents, visit, CTA, helper and signup without raw UTM", async ({ source, campaign, path }) => {
    const entry = await documentAt(`${path}${postingQuery(campaign)}&private=never-save-post#private-fragment`);
    await entry.recordVisit(path);
    const first = entry.acquisition();
    const demo = await documentAt("/demo");
    await demo.recordCtaClick("/demo", "demo_register");
    const helper = await documentAt(tagGuidePath);
    await helper.recordTagHelperAction(tagGuidePath, "prepare");
    const signup = await documentAt("/auth?mode=register");
    expect(signup.acquisition()).toEqual(first);
    expect(first).toMatchObject({ acquisitionSource: source, acquisitionLandingPath: path });
    const { authService } = await import("../api/auth.service");
    await authService.register({ email: "fixture@example.test", password: "fixture-password" });
    for (const endpoint of ["/events/visit", "/events/cta", "/events/tag-helper"]) {
      expect(post).toHaveBeenCalledWith(endpoint, expect.objectContaining({ source, landingPath: path, visitorId: first.visitorId, internal: false }));
    }
    expect(post).toHaveBeenLastCalledWith("/auth/register", expect.objectContaining({ acquisitionSource: source, acquisitionLandingPath: path, visitorId: first.visitorId }));
    const telemetry = JSON.stringify(post.mock.calls.filter(([url]) => url !== "/auth/register"));
    const stored = localStorage.getItem("beranked:acquisition:v2")!;
    for (const value of [telemetry, stored]) {
      expect(value).not.toContain(campaign);
      expect(value).not.toMatch(/utm_|never-save-post|private-fragment|fixture-password|fixture@example/);
    }
  });
  it.each(postingMarkers)("preserves the original 30-day first touch before a later $source visit", async ({ source, campaign, path }) => {
    vi.useFakeTimers();
    const capturedAt = Date.now();
    const first = (await documentAt("/", "https://www.google.com/")).acquisition();
    vi.setSystemTime(capturedAt + 29 * 86400000);
    const later = await documentAt(`${path}${postingQuery(campaign)}`);
    await later.recordVisit(path);
    expect(later.acquisition()).toEqual(first);
    expect(post).toHaveBeenLastCalledWith("/events/visit", expect.objectContaining({ source: "google", visitorId: first.visitorId, landingPath: "/" }));
    vi.setSystemTime(capturedAt + 30 * 86400000);
    const expired = (await documentAt(`${path}${postingQuery(campaign)}`)).acquisition();
    expect(expired.visitorId).not.toBe(first.visitorId);
    expect(expired).toMatchObject({ acquisitionSource: source, acquisitionLandingPath: path });
  });
  it.each(postingMarkers)("keeps documented QA exclusion sticky for $source without replacing its source", async ({ source, campaign, path }) => {
    localStorage.setItem("token", "fixture-session");
    const entry = await documentAt(`${path}${postingQuery(campaign)}&beranked_qa=1`);
    await entry.recordVisit(path);
    const first = entry.acquisition();
    const demo = await documentAt("/demo");
    await demo.recordCtaClick("/demo", "demo_register");
    const helper = await documentAt(tagGuidePath);
    await helper.recordTagHelperAction(tagGuidePath, "copy");
    expect(first).toMatchObject({ acquisitionSource: source, acquisitionLandingPath: path, analyticsInternal: true });
    expect(helper.acquisition()).toEqual(first);
    expect(post).toHaveBeenCalledTimes(3);
    for (const [, body] of post.mock.calls) expect(body).toMatchObject({ source, internal: true, visitorId: first.visitorId });
  });
  it("carries the control-search guide source into registration without retaining raw campaign values", async () => {
    const entry = await documentAt(`${tagGuidePath}${controlSearchQuery}&private=never-save-control#rank-check-journal`);
    await entry.recordVisit(tagGuidePath);
    await entry.recordCtaClick(tagGuidePath, "guide_tags_project_submit");
    const first = entry.acquisition();
    const signup = await documentAt("/auth?mode=register");
    expect(signup.acquisition()).toEqual(first);
    const { authService } = await import("../api/auth.service");
    await authService.register({ email: "fixture@example.test", password: "fixture-password" });
    expect(post).toHaveBeenLastCalledWith("/auth/register", expect.objectContaining({ acquisitionSource: "dsgners", acquisitionLandingPath: tagGuidePath, visitorId: first.visitorId }));
    const telemetry = JSON.stringify(post.mock.calls.filter(([url]) => url !== "/auth/register"));
    expect(telemetry).not.toMatch(/utm_|behance-control-search|never-save-control|rank-check-journal|fixture-password|fixture@example|gallery\//);
    expect(localStorage.getItem("beranked:acquisition:v2")).not.toMatch(/utm_|behance-control-search|never-save-control|rank-check-journal/);
  });
  it("does not replace an earlier first touch when the control-search article is opened", async () => {
    const first = (await documentAt("/", "https://www.google.com/")).acquisition();
    const later = await documentAt(`/demo${controlSearchQuery}`);
    await later.recordVisit("/demo");
    expect(later.acquisition()).toEqual(first);
    expect(post).toHaveBeenLastCalledWith("/events/visit", expect.objectContaining({ source: "google", visitorId: first.visitorId }));
  });
  it("carries the diary landing and source through guide submission and registration without retaining UTM or project URLs", async () => {
    const entry = await documentAt(`${statsGuidePath}${diaryQuery}&private=never-save-diary`);
    await entry.recordVisit(statsGuidePath);
    await entry.recordCtaClick(statsGuidePath, "guide_stats_project_submit");
    const first = entry.acquisition();
    const signup = await documentAt("/auth?mode=register");
    expect(signup.acquisition()).toEqual(first);
    const { authService } = await import("../api/auth.service");
    await authService.register({ email: "fixture@example.test", password: "fixture-password" });
    expect(post).toHaveBeenCalledWith("/events/visit", expect.objectContaining({ source: "dsgners", landingPath: statsGuidePath, path: statsGuidePath, visitorId: first.visitorId }));
    expect(post).toHaveBeenCalledWith("/events/cta", expect.objectContaining({ source: "dsgners", landingPath: statsGuidePath, path: statsGuidePath, cta: "guide_stats_project_submit", visitorId: first.visitorId }));
    expect(post).toHaveBeenLastCalledWith("/auth/register", expect.objectContaining({ acquisitionSource: "dsgners", acquisitionLandingPath: statsGuidePath, visitorId: first.visitorId }));
    const telemetry = JSON.stringify(post.mock.calls.filter(([url]) => url !== "/auth/register"));
    expect(telemetry).not.toMatch(/utm_|behance-search-diary|never-save-diary|fixture-password|fixture@example|gallery\//);
    expect(localStorage.getItem("beranked:acquisition:v2")).not.toMatch(/utm_|behance-search-diary|never-save-diary|gallery\//);
  });
  it.each([
    ["/", "", "direct"],
    ["/guides/test", "https://www.google.com/", "google"],
    [`/demo${dsgnersQuery}`, "", "dsgners"],
  ])("preserves the prior %s first touch when the diary link is opened later", async (path, referrer, expectedSource) => {
    const first = (await documentAt(path, referrer)).acquisition();
    const later = await documentAt(`${statsGuidePath}${diaryQuery}`);
    await later.recordVisit(statsGuidePath);
    expect(later.acquisition()).toEqual(first);
    expect(post).toHaveBeenLastCalledWith("/events/visit", expect.objectContaining({ source: expectedSource, visitorId: first.visitorId }));
  });
  it("keeps diary QA visits and submissions internal across documents", async () => {
    const entry = await documentAt(`${statsGuidePath}${diaryQuery}&beranked_qa=1`);
    await entry.recordVisit(statsGuidePath);
    const first = entry.acquisition();
    const returned = await documentAt(statsGuidePath);
    await returned.recordCtaClick(statsGuidePath, "guide_stats_project_submit");
    expect(returned.acquisition()).toEqual(first);
    expect(first).toMatchObject({ acquisitionSource: "dsgners", acquisitionLandingPath: statsGuidePath, analyticsInternal: true });
    for (const [, body] of post.mock.calls) expect(body).toMatchObject({ source: "dsgners", internal: true, visitorId: first.visitorId });
  });
  it.each([
    ["/", "", "direct"],
    ["/guides/test", "https://www.google.com/", "google"],
    [`/demo${dsgnersQuery}`, "", "dsgners"],
    [`/demo${behanceQuery}`, "", "behance"],
  ])("does not replace the previous %s first touch with Dprofile", async (path, referrer, expectedSource) => {
    const first = (await documentAt(path, referrer)).acquisition();
    const later = await documentAt(`/demo${dprofileQuery}`);
    await later.recordVisit("/demo");
    expect(later.acquisition()).toEqual(first);
    expect(later.acquisition().acquisitionSource).toBe(expectedSource);
    expect(post).toHaveBeenLastCalledWith("/events/visit", expect.objectContaining({ source: expectedSource, visitorId: first.visitorId }));
  });

  it("retains Dprofile across documents, visit, CTA, helper and registration using only fixed metadata", async () => {
    const entry = await documentAt(`/demo${dprofileQuery}&private=never-save-this`, "https://dprofile.ru/fixture?private=never-save-referrer");
    await entry.recordVisit("/demo");
    await entry.recordCtaClick("/demo", "demo_register");
    const first = entry.acquisition();
    const helperPath = "/guides/kak-pravilno-podbirat-tegi-na-behance";
    const helper = await documentAt(helperPath);
    await helper.recordTagHelperAction(helperPath, "prepare");
    expect(helper.acquisition()).toEqual(first);
    const signup = await documentAt("/auth?mode=register");
    expect(signup.acquisition()).toEqual(first);
    const { authService } = await import("../api/auth.service");
    await authService.register({ email: "fixture@example.test", password: "fixture-password" });
    expect(post).toHaveBeenCalledWith("/events/visit", expect.objectContaining({ source: "dprofile", landingPath: "/demo", visitorId: first.visitorId }));
    expect(post).toHaveBeenCalledWith("/events/cta", expect.objectContaining({ source: "dprofile", landingPath: "/demo", cta: "demo_register", visitorId: first.visitorId }));
    expect(post).toHaveBeenCalledWith("/events/tag-helper", expect.objectContaining({ source: "dprofile", landingPath: "/demo", action: "prepare", visitorId: first.visitorId }));
    expect(post).toHaveBeenLastCalledWith("/auth/register", expect.objectContaining({ acquisitionSource: "dprofile", acquisitionLandingPath: "/demo", visitorId: first.visitorId }));
    const telemetry = JSON.stringify(post.mock.calls.filter(([url]) => url !== "/auth/register"));
    expect(telemetry).not.toMatch(/utm_|beranked-uiux-20261211|never-save|fixture-password|fixture@example|dprofile\.ru\/fixture/);
    expect(localStorage.getItem("beranked:acquisition:v2")).not.toMatch(/utm_|beranked-uiux-20261211|never-save|dprofile\.ru\/fixture/);
  });
  it("retains Behance across documents, visit, CTA, helper and registration using only fixed metadata", async () => {
    const entry = await documentAt(`/demo${behanceQuery}&private=never-save-this`, "https://www.behance.net/gallery/123/Fixture?private=never-save-referrer");
    await entry.recordVisit("/demo");
    await entry.recordCtaClick("/demo", "demo_register");
    const first = entry.acquisition();
    const helperPath = "/guides/kak-pravilno-podbirat-tegi-na-behance";
    const helper = await documentAt(helperPath);
    await helper.recordTagHelperAction(helperPath, "prepare");
    expect(helper.acquisition()).toEqual(first);
    const signup = await documentAt("/auth?mode=register");
    expect(signup.acquisition()).toEqual(first);
    const { authService } = await import("../api/auth.service");
    await authService.register({ email: "fixture@example.test", password: "fixture-password" });
    expect(post).toHaveBeenCalledWith("/events/visit", expect.objectContaining({ source: "behance", landingPath: "/demo", visitorId: first.visitorId }));
    expect(post).toHaveBeenCalledWith("/events/cta", expect.objectContaining({ source: "behance", landingPath: "/demo", cta: "demo_register", visitorId: first.visitorId }));
    expect(post).toHaveBeenCalledWith("/events/tag-helper", expect.objectContaining({ source: "behance", landingPath: "/demo", action: "prepare", visitorId: first.visitorId }));
    expect(post).toHaveBeenLastCalledWith("/auth/register", expect.objectContaining({ acquisitionSource: "behance", acquisitionLandingPath: "/demo", visitorId: first.visitorId }));
    const telemetry = JSON.stringify(post.mock.calls.filter(([url]) => url !== "/auth/register"));
    expect(telemetry).not.toMatch(/utm_|beranked-uiux-20261210|never-save|fixture-password|fixture@example|gallery\/123/);
    expect(localStorage.getItem("beranked:acquisition:v2")).not.toMatch(/utm_|beranked-uiux-20261210|never-save|gallery\/123/);
  });
  it.each([
    ["/", "", "direct"],
    ["/guides/test", "https://www.google.com/", "google"],
    [`/demo${dsgnersQuery}`, "", "dsgners"],
  ])("preserves the previous %s touch instead of overwriting it with the case marker", async (path, referrer, expectedSource) => {
    const first = (await documentAt(path, referrer)).acquisition();
    const later = await documentAt(`/demo${behanceQuery}`);
    await later.recordVisit("/demo");
    expect(later.acquisition()).toEqual(first);
    expect(later.acquisition().acquisitionSource).toBe(expectedSource);
    expect(post).toHaveBeenLastCalledWith("/events/visit", expect.objectContaining({ source: expectedSource, visitorId: first.visitorId }));
  });
  it("keeps marked Dprofile QA observations internal across documents and authenticated skips", async () => {
    localStorage.setItem("token", "fixture-private-token");
    const entry = await documentAt(`/demo${dprofileQuery}&beranked_qa=1`);
    await entry.recordVisit("/demo");
    const first = entry.acquisition();
    const returned = await documentAt("/demo");
    await returned.recordCtaClick("/demo", "demo_register");
    expect(returned.acquisition()).toEqual(first);
    expect(first).toMatchObject({ acquisitionSource: "dprofile", acquisitionLandingPath: "/demo", analyticsInternal: true });
    for (const [, body] of post.mock.calls) expect(body).toMatchObject({ source: "dprofile", internal: true, visitorId: first.visitorId });
    expect(JSON.stringify(post.mock.calls)).not.toContain("fixture-private-token");
  });
  it("keeps marked Behance QA observations internal across documents and authenticated skips", async () => {
    localStorage.setItem("token", "fixture-private-token");
    const entry = await documentAt(`/demo${behanceQuery}&beranked_qa=1`);
    await entry.recordVisit("/demo");
    const first = entry.acquisition();
    const returned = await documentAt("/demo");
    await returned.recordCtaClick("/demo", "demo_register");
    expect(returned.acquisition()).toEqual(first);
    expect(first).toMatchObject({ acquisitionSource: "behance", acquisitionLandingPath: "/demo", analyticsInternal: true });
    for (const [, body] of post.mock.calls) expect(body).toMatchObject({ source: "behance", internal: true, visitorId: first.visitorId });
    expect(JSON.stringify(post.mock.calls)).not.toContain("fixture-private-token");
  });
  it("keeps Dsgners through a new document, CTA and registration without leaking query values", async () => {
    const service = await documentAt(`/demo${dsgnersQuery}&private=do-not-retain`);
    await service.recordVisit("/demo");
    await service.recordCtaClick("/demo", "demo_register");
    const first = service.acquisition();
    const returned = await documentAt("/auth?mode=register");
    expect(returned.acquisition()).toEqual(first);
    const { authService } = await import("../api/auth.service");
    await authService.register({ email: "fixture@example.test", password: "fixture-password" });
    expect(post).toHaveBeenCalledWith("/events/visit", expect.objectContaining({ source: "dsgners", landingPath: "/demo" }));
    expect(post).toHaveBeenCalledWith("/events/cta", expect.objectContaining({ source: "dsgners", cta: "demo_register", visitorId: first.visitorId }));
    expect(post).toHaveBeenLastCalledWith("/auth/register", expect.objectContaining({ acquisitionSource: "dsgners", acquisitionLandingPath: "/demo", visitorId: first.visitorId }));
    const telemetry = JSON.stringify(post.mock.calls.filter(([url]) => url !== "/auth/register"));
    expect(telemetry).not.toMatch(/utm_|behance-stats-20261210|do-not-retain|fixture-password|fixture@example/);
    expect(localStorage.getItem("beranked:acquisition:v2")).not.toMatch(/utm_|behance-stats-20261210|do-not-retain/);
  });
  it("does not overwrite an existing first touch on a later marked Dsgners visit", async () => {
    const first = (await documentAt("/guides/test", "https://www.google.com/")).acquisition();
    const later = (await documentAt(`/demo${dsgnersQuery}`)).acquisition();
    expect(later).toEqual(first);
    expect(later.acquisitionSource).toBe("google");
  });
  it("still excludes marked Dsgners QA visits", async () => {
    const service = await documentAt(`/demo${dsgnersQuery}&beranked_qa=1`);
    await service.recordVisit("/demo");
    expect(post).toHaveBeenCalledWith("/events/visit", expect.objectContaining({ source: "dsgners", internal: true }));
    expect(service.acquisition()).toMatchObject({ acquisitionSource: "dsgners", analyticsInternal: true });
  });
  it("keeps the original source and landing through SPA navigation and signup", async () => {
    const service = await documentAt(
      "/guides/test",
      "https://www.google.com/search?q=private-query",
    );
    await service.recordVisit("/guides/test");
    window.history.replaceState({}, "", "/auth?mode=register");
    await service.recordVisit("/auth");
    const signup = service.acquisition();
    expect(signup).toEqual({
      visitorId: expect.any(String),
      acquisitionSource: "google",
      acquisitionLandingPath: "/guides/test",
      analyticsInternal: false,
    });
    expect(post).toHaveBeenLastCalledWith("/events/visit", { ...entryFields,
      visitorId: signup.visitorId,
      path: "/auth",
      source: "google",
      landingPath: "/guides/test",
      internal: false,
    });
    expect(JSON.stringify(post.mock.calls)).not.toContain("private-query");
  });
  it("shares the first touch across tabs and direct return visits", async () => {
    const first = (
      await documentAt("/tags/ui-ux-design", "https://ya.ru/")
    ).acquisition();
    const second = (await documentAt("/auth")).acquisition();
    expect(second).toEqual(first);
    expect(first.acquisitionLandingPath).toBe("/tags/ui-ux-design");
  });
  it("does not replace a first direct touch with a later search visit inside its window", async () => {
    const first = (await documentAt("/guides/test")).acquisition();
    const second = (
      await documentAt("/plans", "https://www.google.com/")
    ).acquisition();
    expect(second).toEqual(first);
    expect(second.acquisitionSource).toBe("direct");
  });
  it("expires the browser identifier after 30 days", async () => {
    vi.useFakeTimers();
    const first = (
      await documentAt("/guides/test", "https://www.google.com/")
    ).acquisition();
    vi.setSystemTime(Date.now() + 31 * 86400000);
    const second = (await documentAt("/tags", "https://ya.ru/")).acquisition();
    expect(second.visitorId).not.toBe(first.visitorId);
    expect(second.acquisitionSource).toBe("yandex");
    expect(second.acquisitionLandingPath).toBe("/tags");
  });
  it("records no fabricated visits when registration only has a declared fallback", async () => {
    const service = await documentAt("/auth", "https://www.google.com/");
    expect(service.acquisition().visitorId).toBeDefined();
    expect(post).not.toHaveBeenCalled();
  });
  it("does not capture authenticated dashboard entry as anonymous first touch", async () => {
    localStorage.setItem("token", "session-secret");
    const service = await documentAt("/");
    await service.recordVisit("/");
    expect(post).not.toHaveBeenCalled();
    expect(localStorage.getItem("beranked:acquisition:v2")).toBeNull();
  });
  it("handles corrupt or unavailable storage and missing crypto without blocking auth", async () => {
    localStorage.setItem("beranked:acquisition:v2", "broken");
    const service = await documentAt("/auth");
    storageWith({
      getItem: () => {
        throw new Error("denied");
      },
    });
    vi.spyOn(crypto, "randomUUID").mockImplementation(() => {
      throw new Error("unavailable");
    });
    expect(service.acquisition()).toEqual({});
    await expect(service.recordVisit("/auth")).resolves.toBeUndefined();
  });
  it("retries failed visits and deduplicates successful calls", async () => {
    const service = await documentAt("/guides/test");
    post.mockRejectedValueOnce(new Error("blocked"));
    await service.recordVisit("/guides/test");
    await service.recordVisit("/guides/test");
    await service.recordVisit("/guides/test");
    expect(post).toHaveBeenCalledTimes(2);
  });
  it("sends internal exclusions even when logged in and preserves them for registration", async () => {
    const service = await documentAt("/guides/test", "https://www.google.com/");
    const before = service.acquisition();
    localStorage.setItem("token", "private-token");
    await service.setAnalyticsInternal(true);
    expect(post).toHaveBeenLastCalledWith("/events/visit", {
      visitorId: before.visitorId,
      path: "/guides/test",
      source: "google",
      landingPath: "/guides/test",
      internal: true,
    });
    expect(service.acquisition().analyticsInternal).toBe(true);
    expect(JSON.stringify(post.mock.calls)).not.toContain("private-token");
  });
  it("supports the QA marker and creates a fresh identity after explicit opt-in", async () => {
    const service = await documentAt("/guides/test?beranked_qa=1");
    await service.recordVisit("/guides/test");
    const internal = service.acquisition();
    expect(internal.analyticsInternal).toBe(true);
    await service.setAnalyticsInternal(false);
    expect(service.analyticsInternal()).toBe(false);
    const next = service.acquisition();
    expect(next.analyticsInternal).toBe(false);
    expect(next.visitorId).not.toBe(internal.visitorId);
    expect(window.location.search).not.toContain("beranked_qa");
  });
});

describe("CTA observations without replacing acquisition", () => {
  it("scopes the generator shortcut to the tag guide separately from registration", async () => {
    const service = await documentAt(tagGuidePath + "?beranked_qa=1&private=never-send");
    for (const other of ["/", statsGuidePath, "/behance-tag-generator", tagGuidePath + "/", tagGuidePath + "?private"]) {
      await service.recordCtaClick(other, "guide_tags_generator");
    }
    expect(post).not.toHaveBeenCalled();
    await service.recordCtaClick(tagGuidePath, "guide_tags_generator");
    await service.recordCtaClick(tagGuidePath, "guide_tags_generator");
    expect(post).toHaveBeenCalledExactlyOnceWith("/events/cta", { ...entryFields,
      visitorId: service.acquisition().visitorId, path: tagGuidePath, landingPath: tagGuidePath,
      source: "direct", cta: "guide_tags_generator", internal: true,
    });
  });

  it("attributes generator signup only on its exact public route without recording input", async () => {
    const path = "/behance-tag-generator";
    const service = await documentAt(`${path}?tag=private-input#results`, "https://www.google.com/search?q=private-query");
    const touch = service.acquisition();
    expect(publicAcquisitionPath(path)).toBe(path);
    for (const alias of [`${path}/`, `${path}.html`, `${path}/other`, `${path}?tag=x`, `${path}#results`, `${path}-extra`]) {
      expect(publicAcquisitionPath(alias)).toBeUndefined();
      await service.recordVisit(alias);
      await service.recordCtaClick(alias, "generator_register");
    }
    for (const other of ["/", "/demo", "/auth", "/tags", "/tags/ui-ux-design", tagGuidePath]) {
      await service.recordCtaClick(other, "generator_register");
    }
    await service.recordCtaClick(path, "landing_register");
    await service.recordCtaClick(path, "guide_register");
    await service.recordCtaClick(path, "demo_register");
    expect(post).not.toHaveBeenCalled();
    await service.recordVisit(path);
    await service.recordCtaClick(path, "generator_register");
    await service.recordCtaClick(path, "generator_register");
    const observation = { ...entryFields, visitorId: touch.visitorId, path, source: "google", landingPath: path, internal: false };
    expect(post.mock.calls).toEqual([
      ["/events/visit", observation],
      ["/events/cta", { ...observation, cta: "generator_register" }],
    ]);
    const signup = await documentAt("/auth?mode=register");
    expect(signup.acquisition()).toEqual({
      visitorId: touch.visitorId, acquisitionSource: "google", acquisitionLandingPath: path, analyticsInternal: false,
    });
    expect(localStorage.getItem("beranked:acquisition:v2")).not.toMatch(/private-input|private-query|results/);
  });

  it("records a demo project submission only on the exact demo placement and separately from its banner", async () => {
    const service = await documentAt("/demo?private=never-send", "https://www.google.com/search?q=never-send-query");
    const before = service.acquisition();
    for (const path of ["/", "/guides/other", "/demo/", "/demo?private=never-send", "/auth"]) {
      await service.recordCtaClick(path, "demo_project_submit");
    }
    expect(post).not.toHaveBeenCalled();
    await service.recordCtaClick("/demo", "demo_project_submit");
    await service.recordCtaClick("/demo", "demo_project_submit");
    await service.recordCtaClick("/demo", "demo_register");
    expect(post).toHaveBeenCalledTimes(2);
    expect(post).toHaveBeenCalledWith("/events/cta", { ...entryFields,
      visitorId: before.visitorId, path: "/demo", cta: "demo_project_submit", source: "google", landingPath: "/demo", internal: false,
    });
    expect(post).toHaveBeenLastCalledWith("/events/cta", expect.objectContaining({ cta: "demo_register" }));
    expect(service.acquisition()).toEqual(before);
    expect(JSON.stringify(post.mock.calls)).not.toMatch(/private|never-send|behance\.net/);
  });
  it.each([
    ["/guides/kak-pravilno-podbirat-tegi-na-behance", "guide_tags_project_submit"],
    ["/guides/statistika-behance-i-pozicii-po-tegam", "guide_stats_project_submit"],
  ] as const)("records the fixed valid form placement only on its exact guide: %s", async (path, cta) => {
    const service = await documentAt(`${path}?private=never-send`, "https://www.google.com/search?q=never-send-query");
    const before = service.acquisition();
    await service.recordCtaClick("/guides/other", cta);
    await service.recordCtaClick(`${path}/`, cta);
    await service.recordCtaClick(`${path}?private=never-send`, cta);
    await service.recordCtaClick(path, cta === "guide_tags_project_submit" ? "guide_stats_project_submit" : "guide_tags_project_submit");
    expect(post).not.toHaveBeenCalled();
    await service.recordCtaClick(path, cta);
    await service.recordCtaClick(path, cta);
    expect(post).toHaveBeenCalledExactlyOnceWith("/events/cta", { ...entryFields,
      visitorId: before.visitorId, path, cta, source: "google", landingPath: path, internal: false,
    });
    expect(service.acquisition()).toEqual(before);
    expect(JSON.stringify(post.mock.calls)).not.toMatch(/private|never-send|behance\.net/);
  });
  it("keeps the first landing/source and records clicks separately from visits", async () => {
    const service = await documentAt(
      "/guides/test?utm_source=private-campaign",
      "https://www.google.com/search?q=private-query",
    );
    const before = service.acquisition();
    await service.recordCtaClick("/guides/test", "guide_demo");
    await service.recordCtaClick("/guides/test", "guide_demo");
    window.history.replaceState({}, "", "/demo");
    await service.recordCtaClick("/demo", "demo_register");
    expect(post).toHaveBeenCalledTimes(2);
    expect(post).toHaveBeenLastCalledWith("/events/cta", { ...entryFields,
      visitorId: before.visitorId,
      path: "/demo",
      cta: "demo_register",
      source: "campaign",
      landingPath: "/guides/test",
      internal: false,
    });
    expect(service.acquisition()).toEqual(before);
    expect(post.mock.calls.every(([path]) => path === "/events/cta")).toBe(true);
    expect(JSON.stringify(post.mock.calls)).not.toMatch(/private-campaign|private-query/);
  });

  it("ignores mismatched placements and private paths without transmitting them", async () => {
    const service = await documentAt("/");
    await service.recordCtaClick("/admin", "landing_register");
    await service.recordCtaClick("/guides/test?email=private", "guide_register");
    await service.recordCtaClick("/demo", "landing_register");
    await service.recordCtaClick("/", "guide_demo");
    expect(post).not.toHaveBeenCalled();
    expect(localStorage.getItem("beranked:acquisition:v2")).toBeNull();
  });

  it("retries a failed observation and never rejects navigation callers", async () => {
    const service = await documentAt("/");
    post.mockRejectedValueOnce(new Error("blocked"));
    await expect(service.recordCtaClick("/", "landing_register")).resolves.toBeUndefined();
    await service.recordCtaClick("/", "landing_register");
    await service.recordCtaClick("/", "landing_register");
    expect(post).toHaveBeenCalledTimes(2);
    storageWith({ getItem: () => { throw new Error("denied"); } });
    await expect(service.recordCtaClick("/", "landing_demo")).resolves.toBeUndefined();
  });

  it("excludes authenticated visits but still marks explicit internal QA clicks", async () => {
    localStorage.setItem("token", "private-token");
    const service = await documentAt("/demo");
    await service.recordCtaClick("/demo", "demo_register");
    expect(post).not.toHaveBeenCalled();
    const qa = await documentAt("/demo?beranked_qa=1");
    await qa.recordCtaClick("/demo", "demo_register");
    expect(post).toHaveBeenCalledWith("/events/cta", expect.objectContaining({ internal: true }));
    expect(JSON.stringify(post.mock.calls)).not.toContain("private-token");
  });
});

describe.each([
  { path: "/behance-title-generator", actions: ["generate", "copy", "save", "to_tags", "to_description"], invalid: ["download", "check", "recheck"] },
  { path: "/behance-description-generator", actions: ["generate", "copy", "save", "to_tags", "download"], invalid: ["to_description", "check", "recheck"] },
  { path: "/behance-cover-checker", actions: ["check", "recheck", "copy", "download"], invalid: ["generate", "save", "to_tags", "to_description"] },
  { path: "/behance-project-audit", actions: ["check", "recheck", "copy", "download"], invalid: ["generate", "save", "to_tags", "to_description"] },
  { path: "/behance-competitor-analysis", actions: ["check", "recheck", "copy", "download"], invalid: ["generate", "save", "to_tags", "to_description", "to_monitoring"] },
] as const)("Case tool observations on $path", ({ path, actions, invalid }) => {

  it("uses only the fixed public route, actions and modes without content or query parameters", async () => {
    expect(publicAcquisitionPath(path)).toBe(path);
    const tool = await documentAt(path + "?private=secret#note", "https://www.google.com/");
    const first = tool.acquisition();
    expect(first).toMatchObject({ acquisitionLandingPath: path, acquisitionSource: "google" });
    const common = { ...entryFields, visitorId: first.visitorId, path, source: "google", landingPath: path, internal: false };
    await tool.recordVisit(path);
    expect(post).toHaveBeenCalledWith("/events/visit", common);
    post.mockClear();
    for (const mode of ["custom", "example"] as const) {
      for (const action of actions) {
        await Promise.all([tool.recordCaseToolAction(path, action, mode), tool.recordCaseToolAction(path, action, mode)]);
        expect(post).toHaveBeenLastCalledWith("/events/case-tool?mode=" + mode, { ...common, action });
      }
    }
    expect(post).toHaveBeenCalledTimes(actions.length * 2);
    expect(JSON.stringify(post.mock.calls)).not.toMatch(/secret|note/);
    expect(localStorage.getItem("beranked:acquisition:v2")).not.toMatch(/secret|note/);
  });

  it("refuses other paths and missing, free-form or tag-only modes and actions before storing an ID", async () => {
    const tool = await documentAt(path);
    for (const other of ["/", "/behance-tag-generator", path + "/", path + "?q=secret", path + "#private", "constructor", "__proto__"]) {
      await tool.recordCaseToolAction(other, "copy", "custom");
    }
    for (const value of [...invalid, undefined, null, "", "generate&text=secret", "check?file=secret", "manual", "description", "csv", "edit", {}]) {
      await tool.recordCaseToolAction(path, value as never, "custom");
      await tool.recordCaseToolAction(path, "copy", value as never);
    }
    expect(post).not.toHaveBeenCalled();
    expect(localStorage.getItem("beranked:acquisition:v2")).toBeNull();
  });

  it("skips hidden or signed-in visits and marks explicit QA as internal, with retry after a failed observation", async () => {
    const tool = await documentAt(path);
    vi.spyOn(document, "visibilityState", "get").mockReturnValueOnce("hidden");
    await tool.recordCaseToolAction(path, actions[0], "custom");
    localStorage.setItem("token", "private-token");
    await tool.recordCaseToolAction(path, actions[0], "custom");
    expect(post).not.toHaveBeenCalled();
    const qa = await documentAt(path + "?beranked_qa=1");
    post.mockRejectedValueOnce(new Error("network"));
    await qa.recordCaseToolAction(path, actions[0], "example");
    await qa.recordCaseToolAction(path, actions[0], "example");
    expect(post).toHaveBeenCalledTimes(2);
    expect(post).toHaveBeenLastCalledWith("/events/case-tool?mode=example", expect.objectContaining({ internal: true, path }));
    expect(JSON.stringify(post.mock.calls)).not.toContain("private-token");
  });
});

it("keeps image, local file details and reports out of cover requests and attribution storage", async () => {
  const path = "/behance-cover-checker";
  const tool = await documentAt(path + "?filename=private.png&width=8181#private-report");
  expect(tool.COVER_TOOL_PATH).toBe(path);
  const fields = { ...entryFields, visitorId: tool.acquisition().visitorId, landingPath: path, path, source: "direct", internal: false };
  await tool.recordVisit(path);
  await tool.recordCaseToolAction(path, { action: "check", image: "data:image/png;base64,private" } as never, "custom");
  await tool.recordCaseToolAction(path, "check", "custom");
  await tool.recordCaseToolAction(path, "recheck", "example");
  expect(post.mock.calls).toEqual([
    ["/events/visit", fields],
    ["/events/case-tool?mode=custom", { ...fields, action: "check" }],
    ["/events/case-tool?mode=example", { ...fields, action: "recheck" }],
  ]);
  expect(localStorage.getItem("beranked:acquisition:v2")).not.toMatch(/private|filename|width|image|report/);
});

it("keeps cover and audit actions distinct and sends no project, report or image content", async () => {
  const cover = "/behance-cover-checker";
  const audit = "/behance-project-audit";
  const service = await documentAt(cover, "https://www.google.com/");
  expect(service.AUDIT_TOOL_PATH).toBe(audit);
  const fields = { ...entryFields, visitorId: service.acquisition().visitorId, landingPath: cover, source: "google", internal: false };
  await service.recordVisit(cover);
  await service.recordCaseToolAction(cover, "check", "custom");
  window.history.replaceState({ photo: "data:image/png;base64,private" }, "", audit + "?title=private#report");
  await service.recordVisit(audit);
  await service.recordCaseToolAction(audit, { action: "check", project: "private" } as never, "custom");
  await service.recordCaseToolAction(audit, "check", { photo: "private" } as never);
  await service.recordCaseToolAction(audit, "check", "custom");
  await service.recordCaseToolAction(audit, "copy", "example");
  expect(post.mock.calls).toEqual([
    ["/events/visit", { ...fields, path: cover }],
    ["/events/case-tool?mode=custom", { ...fields, path: cover, action: "check" }],
    ["/events/visit", { ...fields, path: audit }],
    ["/events/case-tool?mode=custom", { ...fields, path: audit, action: "check" }],
    ["/events/case-tool?mode=example", { ...fields, path: audit, action: "copy" }],
  ]);
  expect(localStorage.getItem("beranked:acquisition:v2")).not.toMatch(/private|photo|title|image|report/);
});

it("keeps the comparison landing distinct without sending project data, publication dates or a monitoring CTA", async () => {
  const path = "/behance-competitor-analysis";
  const project = { title: "Private case", url: "https://www.behance.net/gallery/123/private", date: "2026-12-01" };
  const service = await documentAt(path + "?" + new URLSearchParams(project), "https://www.google.com/");
  expect(service.COMPETITOR_TOOL_PATH).toBe(path);
  window.history.replaceState({ projects: [project] }, "", window.location.href);
  const fields = { ...entryFields, visitorId: service.acquisition().visitorId, landingPath: path, source: "google", internal: false };
  await service.recordVisit(path);
  await service.recordCaseToolAction(path, project as never, "custom");
  await service.recordCaseToolAction(path, "check", project as never);
  await service.recordCaseToolAction(path, "check", "custom");
  await service.recordCaseToolAction(path, "copy", "example");
  await service.recordCtaClick(path, "to_monitoring" as never);
  const audit = service.AUDIT_TOOL_PATH;
  window.history.replaceState({}, "", audit);
  await service.recordVisit(audit);
  await service.recordCaseToolAction(audit, "check", "custom");
  expect(post.mock.calls).toEqual([
    ["/events/visit", { ...fields, path }],
    ["/events/case-tool?mode=custom", { ...fields, path, action: "check" }],
    ["/events/case-tool?mode=example", { ...fields, path, action: "copy" }],
    ["/events/visit", { ...fields, path: audit }],
    ["/events/case-tool?mode=custom", { ...fields, path: audit, action: "check" }],
  ]);
  expect(localStorage.getItem("beranked:acquisition:v2")).not.toMatch(/private|2026-12-01|gallery|title|url/i);
});

describe("Title to description to tags", () => {
  it.each([false, true])("preserves the original landing and QA state without leaking the project, QA %s", async internal => {
    const first = "/behance-title-generator";
    const next = "/behance-description-generator";
    const service = await documentAt(first + "?private=secret" + (internal ? "&beranked_qa=1" : ""), "https://yandex.ru/");
    expect(service.CASE_TOOL_PATH).toBe(first);
    expect(service.DESCRIPTION_TOOL_PATH).toBe(next);
    const shared = { ...entryFields, visitorId: service.acquisition().visitorId, landingPath: first, source: "yandex", internal };
    const endpoint = "/events/case-tool?mode=custom";
    await service.recordVisit(first);
    await service.recordCaseToolAction(first, "generate", "custom");
    await service.recordCaseToolAction(first, "to_description", "custom");
    window.history.replaceState({}, "", next);
    await service.recordVisit(next);
    await service.recordCaseToolAction(next, "generate", "custom");
    await service.recordCaseToolAction(next, "download", "custom");
    await service.recordCaseToolAction(next, "to_tags", "custom");
    expect(post.mock.calls).toEqual([
      ["/events/visit", { ...shared, path: first }],
      [endpoint, { ...shared, path: first, action: "generate" }],
      [endpoint, { ...shared, path: first, action: "to_description" }],
      ["/events/visit", { ...shared, path: next }],
      [endpoint, { ...shared, path: next, action: "generate" }],
      [endpoint, { ...shared, path: next, action: "download" }],
      [endpoint, { ...shared, path: next, action: "to_tags" }],
    ]);
  });
});

describe("Tag generator observations", () => {
  const path = "/behance-tag-generator";

  it("counts each generator action once alongside the visit and signup CTA, with no free text", async () => {
    const service = await documentAt(`${path}?niche=packaging-label&utm_source=dsgners&utm_medium=article&utm_campaign=beranked-coffee-tags-202612&private=never-save`);
    const common = { ...entryFields, visitorId: service.acquisition().visitorId, path, landingPath: path, source: "dsgners-coffee-tags", internal: false };
    await service.recordVisit(path);
    for (const action of ["edit", "copy", "csv"] as const) {
      await Promise.all([service.recordTagGeneratorAction(path, action), service.recordTagGeneratorAction(path, action)]);
      await service.recordTagGeneratorAction(path, action);
    }
    await service.recordCtaClick(path, "generator_register");
    expect(post.mock.calls).toEqual([
      ["/events/visit", common],
      ["/events/tag-generator", { ...common, action: "edit" }],
      ["/events/tag-generator", { ...common, action: "copy" }],
      ["/events/tag-generator", { ...common, action: "csv" }],
      ["/events/cta", { ...common, cta: "generator_register" }],
    ]);
    expect(localStorage.getItem("beranked:acquisition:v2")).not.toMatch(/utm_|niche|packaging-label|never-save/);
  });

  it("sends a fixed mode only and deduplicates per action per mode", async () => {
    const service = await documentAt(path + "?private=hidden");
    await service.recordTagGeneratorAction(path, "edit", "private" as never);
    expect(post).not.toHaveBeenCalled();
    for (const mode of ["example", "description", "manual"] as const) {
      await service.recordTagGeneratorAction(path, "edit", mode);
      await service.recordTagGeneratorAction(path, "edit", mode);
    }
    expect(post.mock.calls.map(([url]) => url)).toEqual([
      "/events/tag-generator?mode=example",
      "/events/tag-generator?mode=description",
      "/events/tag-generator?mode=manual",
    ]);
    expect(JSON.stringify(post.mock.calls)).not.toMatch(/hidden|private/);
  });

  it("rejects unknown actions and wrong routes before creating a touch", async () => {
    const service = await documentAt(path);
    for (const other of [tagGuidePath, "/demo", path + "/", path + "?tag=private"]) {
      await service.recordTagGeneratorAction(other, "copy");
    }
    await service.recordTagGeneratorAction(path, "prepare" as never);
    await service.recordTagGeneratorAction(path, "private" as never);
    expect(post).not.toHaveBeenCalled();
    expect(localStorage.getItem("beranked:acquisition:v2")).toBeNull();
  });

  it("keeps the original source after navigation and retries failed requests without blocking the picker", async () => {
    const entry = await documentAt("/demo", "https://www.google.com/");
    const first = entry.acquisition();
    const service = await documentAt(path);
    post.mockRejectedValueOnce(new Error("offline"));
    await expect(service.recordTagGeneratorAction(path, "edit")).resolves.toBeUndefined();
    await service.recordTagGeneratorAction(path, "edit");
    expect(post).toHaveBeenCalledTimes(2);
    expect(post).toHaveBeenLastCalledWith("/events/tag-generator", { ...entryFields,
      visitorId: first.visitorId, path, action: "edit", source: "google", landingPath: "/demo", internal: false,
    });
  });

  it("skips hidden and signed-in traffic while keeping explicit QA events internal", async () => {
    const service = await documentAt(path);
    vi.spyOn(document, "visibilityState", "get").mockReturnValueOnce("hidden");
    await service.recordTagGeneratorAction(path, "edit");
    localStorage.setItem("token", "private-token");
    await service.recordTagGeneratorAction(path, "copy");
    expect(post).not.toHaveBeenCalled();
    const qa = await documentAt(path + "?beranked_qa=1");
    await qa.recordTagGeneratorAction(path, "csv");
    const again = await documentAt(path);
    await again.recordTagGeneratorAction(path, "edit");
    expect(post).toHaveBeenCalledTimes(2);
    for (const [, body] of post.mock.calls) expect(body).toMatchObject({ internal: true, path });
    expect(JSON.stringify(post.mock.calls)).not.toContain("private-token");
  });
});

describe("Tag helper observations without retaining entered content", () => {
  const helperPath = "/guides/kak-pravilno-podbirat-tegi-na-behance";

  it("keeps the first Dsgners touch and deduplicates each action separately from visits and CTA", async () => {
    const entry = await documentAt(`/demo${dsgnersQuery}&private=never-retain`);
    await entry.recordVisit("/demo");
    const first = entry.acquisition();
    const service = await documentAt(helperPath);
    await service.recordTagHelperAction(helperPath, "prepare");
    await service.recordTagHelperAction(helperPath, "prepare");
    await service.recordTagHelperAction(helperPath, "copy");
    await service.recordTagHelperAction(helperPath, "copy");
    const calls = post.mock.calls.filter(([url]) => url === "/events/tag-helper");
    expect(calls).toHaveLength(2);
    expect(calls.map(([, body]) => body.action)).toEqual(["prepare", "copy"]);
    expect(calls[0][1]).toEqual({ ...entryFields, visitorId: first.visitorId, path: helperPath, action: "prepare", source: "dsgners", landingPath: "/demo", internal: false });
    expect(service.acquisition()).toEqual(first);
    expect(JSON.stringify(calls)).not.toMatch(/utm_|never-retain|behance-stats-20261210|tags|result|input/);
    expect(post.mock.calls.filter(([url]) => url === "/events/cta")).toHaveLength(0);
  });

  it("ignores arbitrary actions, private parameters, and all other pages without creating a touch", async () => {
    const service = await documentAt(helperPath);
    await service.recordTagHelperAction("/guides/test", "prepare");
    await service.recordTagHelperAction(`${helperPath}?tags=private`, "copy");
    await service.recordTagHelperAction(helperPath, "private-user-input" as never);
    expect(post).not.toHaveBeenCalled();
    expect(localStorage.getItem("beranked:acquisition:v2")).toBeNull();
  });

  it("retries failed reports without blocking local work and skips authenticated/hidden visits", async () => {
    const service = await documentAt(helperPath);
    post.mockRejectedValueOnce(new Error("blocked"));
    await expect(service.recordTagHelperAction(helperPath, "prepare")).resolves.toBeUndefined();
    await service.recordTagHelperAction(helperPath, "prepare");
    await service.recordTagHelperAction(helperPath, "prepare");
    expect(post).toHaveBeenCalledTimes(2);
    localStorage.setItem("token", "private-token");
    await service.recordTagHelperAction(helperPath, "copy");
    expect(post).toHaveBeenCalledTimes(2);
    localStorage.removeItem("token");
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    await service.recordTagHelperAction(helperPath, "copy");
    expect(post).toHaveBeenCalledTimes(2);
    storageWith({ getItem: () => { throw new Error("denied"); } });
    await expect(service.recordTagHelperAction(helperPath, "copy")).resolves.toBeUndefined();
  });

  it("marks QA actions as internal even with an authenticated admin", async () => {
    localStorage.setItem("token", "private-token");
    const service = await documentAt(`${helperPath}?beranked_qa=1`);
    await service.recordTagHelperAction(helperPath, "prepare");
    expect(post).toHaveBeenCalledWith("/events/tag-helper", expect.objectContaining({ action: "prepare", internal: true, path: helperPath }));
    expect(JSON.stringify(post.mock.calls)).not.toContain("private-token");
  });
});

it("does not block registration when crypto and storage are unavailable", async () => {
  await documentAt("/auth");
  storageWith({
    getItem: () => {
      throw new Error("denied");
    },
  });
  vi.spyOn(crypto, "randomUUID").mockImplementation(() => {
    throw new Error("unavailable");
  });
  const { authService } = await import("../api/auth.service");
  await expect(
    authService.register({
      email: "fixture@example.test",
      password: "fixture-password",
    }),
  ).resolves.toEqual({ success: true });
  expect(post).toHaveBeenCalledWith("/auth/register", {
    email: "fixture@example.test",
    password: "fixture-password",
  });
  expect(post).not.toHaveBeenCalledWith("/events/visit", expect.anything());
});

it("adopts cross-tab opt-in and its new shared identity instead of the sticky excluded ID", async () => {
  const tabA = await documentAt("/guides/test", "https://www.google.com/");
  const old = tabA.acquisition();
  await tabA.setAnalyticsInternal(true);
  const tabB = await documentAt("/admin");
  await tabB.setAnalyticsInternal(false);
  window.history.replaceState({}, "", "/guides/new");
  const fresh = tabB.acquisition();
  expect(fresh.visitorId).not.toBe(old.visitorId);
  expect(tabA.analyticsInternal()).toBe(false);
  await tabA.recordVisit("/guides/new");
  expect(tabA.acquisition()).toEqual(fresh);
  expect(post).toHaveBeenLastCalledWith("/events/visit", { ...entryFields,
    visitorId: fresh.visitorId,
    path: "/guides/new",
    source: "direct",
    landingPath: "/guides/new",
    internal: false,
  });
});

it("honors current-document opt-in even when storage writes fail and the URL contains QA", async () => {
  const service = await documentAt("/guides/test?beranked_qa=1");
  const old = service.acquisition();
  storageWith({
    removeItem: () => {
      throw new Error("denied");
    },
    setItem: () => {
      throw new Error("denied");
    },
  });
  await expect(service.setAnalyticsInternal(false)).rejects.toThrow(
    "could not be persisted",
  );
  expect(service.analyticsInternal()).toBe(false);
  expect(service.acquisition().visitorId).not.toBe(old.visitorId);
  expect(service.acquisition().analyticsInternal).toBe(false);
  expect(window.location.search).not.toContain("beranked_qa");
});

it("marks an authenticated admin browser with a public placeholder and never sends /admin", async () => {
  const service = await documentAt("/admin");
  localStorage.setItem("token", "private-session");
  await service.setAnalyticsInternal(true);
  expect(post).toHaveBeenLastCalledWith("/events/visit", {
    visitorId: expect.any(String),
    path: "/",
    landingPath: "/",
    source: "direct",
    internal: true,
  });
});

it.each(["workshop_example","workshop_pricing"] as const)("limits %s to fixed placements, separates QA and sends no text", async cta => {
  const path = "/behance-project-audit";
  const service = await documentAt(path + "?beranked_qa=1");
  post.mockClear();
  await service.recordCtaClick("/behance-tag-generator", cta);
  await service.recordCtaClick("/plans", cta);
  expect(post).not.toHaveBeenCalled();
  await service.recordCtaClick(path, cta);
  await service.recordCtaClick(path, cta);
  expect(post).toHaveBeenCalledTimes(1);
  expect(post).toHaveBeenCalledWith("/events/cta",expect.objectContaining({path,cta,internal:true}));
  expect(Object.keys(post.mock.calls[0][1]).sort()).toEqual(["cta","entryId","entrySource","internal","landingPath","path","source","visitorId"]);
});

describe("entry and first-touch coexistence", () => {
  it("counts an accepted landing link once in the current ad entry without sending the URL", async () => {
    const service = await documentAt("/?utm_source=telegram&utm_medium=community&utm_campaign=beranked-rank-01&utm_content=ad01");
    await service.recordVisit("/");
    await service.recordCtaClick("/auth", "landing_project_submit");
    await service.recordCtaClick("/", "landing_project_submit");
    await service.recordCtaClick("/", "landing_project_submit");
    const page = post.mock.calls[0][1];
    expect(page.entrySource).toBe("rank-tg-01");
    expect(post).toHaveBeenCalledTimes(2);
    expect(post.mock.calls[1]).toEqual(["/events/cta", { ...page, cta: "landing_project_submit" }]);
    expect(JSON.stringify(post.mock.calls)).not.toMatch(/utm_|gallery|behance.net/);
  });

  it("separates a repeat reader's campaign, keeps the signup and actions together and never records private values", async () => {
    const first = await documentAt("/demo" + dsgnersQuery);
    await first.recordVisit("/demo");
    await first.recordDemoPreview();
    await first.recordDemoPreview();
    const [page, preview] = post.mock.calls.map(([,body])=>body);
    expect(page.entrySource).toBe("dsgners-stats");
    expect(preview.entryId).toBe(page.entryId);
    expect(post).toHaveBeenCalledTimes(2);
    const path = "/behance-description-generator";
    const second = await documentAt(path + postingQuery("beranked-schedule-p06-202612") + "&code=private-string&beranked_qa=1");
    await second.recordVisit(path);
    await second.recordCaseToolAction(path,"generate","example");
    const landing = post.mock.calls[2][1];
    expect(landing.entryId).not.toBe(page.entryId);
    expect(landing).toMatchObject({source:"dsgners",entrySource:"dsgners-schedule",visitorId:page.visitorId,internal:true});
    expect(post.mock.calls[3][1].entryId).toBe(landing.entryId);
    const signup = await documentAt("/auth?mode=register");
    await signup.recordVisit("/auth");
    expect(post.mock.calls[4][1].entryId).toBe(landing.entryId);
    const {registrationEntry}=await import("../services/entry");
    expect(registrationEntry(page.visitorId)).toEqual({entryId:landing.entryId});
    expect(registrationEntry(crypto.randomUUID())).toEqual({});
    expect(JSON.stringify(sessionStorage)+JSON.stringify(post.mock.calls)).not.toContain("private-string");
  });

  it("does not inflate a reload or merge repeated same-path UTM arrivals", async () => {
    const page = await documentAt("/demo"+diaryQuery);
    await page.recordVisit("/demo");
    const first = post.mock.calls[0][1];
    expect(first.entrySource).toBe("dsgners-diary");
    vi.stubGlobal("performance",{ getEntriesByType:()=>[{type:"reload"}] });
    const reload = await documentAt("/demo"+diaryQuery);
    await reload.recordVisit("/demo");
    expect(post.mock.calls[1][1].entryId).toBe(first.entryId);
    window.history.replaceState({}, "", "/demo"+controlSearchQuery);
    await reload.recordVisit("/demo");
    expect(post.mock.calls[2][1].entrySource).toBe("dsgners-control");
    expect(post.mock.calls[2][1].entryId).not.toBe(first.entryId);
  });
});

it.each([
  ["cover", "telegram-cover"],
  ["manual", "telegram-review"],
  ["unknown", "campaign"],
  ["cover&utm_source=telegram", "campaign"],
  ["cover&utm_campaign=manual", "campaign"],
])("attributes only unambiguous review links (%s)", async (campaign, source) => {
  const service = await documentAt("/demo?utm_source=telegram&utm_medium=review&utm_campaign=" + campaign + "&beranked_qa=1");
  await service.recordVisit("/demo");
  const visit = post.mock.calls[0][1];
  expect(visit).toMatchObject({ entrySource: source, internal: true });
  const auth = await documentAt("/auth?mode=register");
  await auth.recordVisit("/auth");
  expect(post.mock.calls[1][1].entryId).toBe(visit.entryId);
});
