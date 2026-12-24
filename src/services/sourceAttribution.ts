// IDs 31–42 belong to the archive and must not be used for new placements.
export type Placement = `site-${string}`;
export const placementCodes = Array.from({ length: 219 }, (_, i) => i + 1)
  .filter((id) => id <= 30 || id >= 43)
  .map((id): Placement => `site-${String(id).padStart(3, "0")}`);

export const ACQUISITION_SOURCES = [
  ...placementCodes,
  "direct",
  "google",
  "yandex",
  "referral",
  "campaign",
  "dsgners",
  "dsgners-case-presentation",
  "dsgners-uiux-query-selection",
  "dsgners-coffee-tags",
  "behance",
  "dprofile",
  "dsgners-lookbook",
  "dprofile-lookbook",
  "behance-lookbook",
  "cyrillicdesign-lookbook",
  "compare-telegram",
  "compare-course",
  "compare-article",
  "compare-share",
  "rank-behance",
  "rank-tg-01",
  "rank-tg-02",
  "rank-tg-03",
  "rank-tg-04",
  "rank-tg-05",
  "dsgners-schedule",
  "dsgners-slot",
  "dprofile-slot",
  "behance-slot",
] as const;
export type AcquisitionSource = (typeof ACQUISITION_SOURCES)[number];
export const CASE_TOOL_PATH = "/behance-title-generator";
export const DESCRIPTION_TOOL_PATH = "/behance-description-generator";
export const COVER_TOOL_PATH = "/behance-cover-checker";
export const AUDIT_TOOL_PATH = "/behance-project-audit";
export const COMPETITOR_TOOL_PATH = "/behance-competitor-analysis";
export const PUBLIC_ACQUISITION_PATH =
  /^\/(?:tags(?:\/[a-z0-9-]+)?|guides(?:\/[a-z0-9-]+)?|behance-tag-generator|behance-title-generator|behance-description-generator|behance-cover-checker|behance-project-audit|behance-competitor-analysis|plans|help|demo|auth)?$/;

export function publicAcquisitionPath(path: string): string | undefined {
  return path.length <= 200 && PUBLIC_ACQUISITION_PATH.test(path)
    ? path
    : undefined;
}

// Only search hosts qualify. Service subdomains (mail, Search Console,
// Webmaster, accounts, Metrika, etc.) deliberately remain referrals.
const GOOGLE_DOMAINS = new Set([
  "google.com",
  "google.ru",
  "google.co.uk",
  "google.com.ua",
  "google.de",
  "google.fr",
  "google.es",
  "google.it",
  "google.nl",
  "google.pl",
  "google.ca",
  "google.com.au",
  "google.co.jp",
  "google.com.br",
  "google.com.tr",
  "google.co.in",
  "google.kz",
]);
const YANDEX_DOMAINS = new Set([
  "yandex.ru",
  "yandex.com",
  "yandex.by",
  "yandex.kz",
  "yandex.uz",
  "ya.ru",
]);

// Fixed publication markers only. Never persist raw query values.
const DSGNERS_ARTICLE = {
  utm_source: "dsgners",
  utm_medium: "article",
  utm_campaign: "behance-stats-20261210",
};
const DSGNERS_SEARCH_DIARY = {
  utm_source: "dsgners",
  utm_medium: "article",
  utm_campaign: "behance-search-diary-20261212",
};
const DSGNERS_CONTROL_SEARCH = {
  utm_source: "dsgners",
  utm_medium: "article",
  utm_campaign: "behance-control-search-20261213",
};
const DSGNERS_CASE_PRESENTATION = {
  utm_source: "dsgners",
  utm_medium: "article",
  utm_campaign: "beranked-case-presentation-202612",
};
const DSGNERS_UIUX_QUERY_SELECTION = {
  utm_source: "dsgners",
  utm_medium: "article",
  utm_campaign: "beranked-uiux-query-selection-202612",
};
const DSGNERS_COFFEE_TAGS = {
  utm_source: "dsgners",
  utm_medium: "article",
  utm_campaign: "beranked-coffee-tags-202612",
};
const BEHANCE_CASE = {
  utm_source: "behance",
  utm_medium: "portfolio",
  utm_campaign: "beranked-uiux-20261210",
};
const DPROFILE_CASE = {
  utm_source: "dprofile",
  utm_medium: "portfolio",
  utm_campaign: "beranked-uiux-20261211",
};
const SCHEDULE_MARKERS = [
  [
    "dsgners-schedule",
    {
      utm_source: "dsgners",
      utm_medium: "article",
      utm_campaign: "beranked-schedule-p06-202612",
    },
  ],
] as const;
const RANK_MARKERS = [
  ["rank-behance", { utm_source: "behance", utm_medium: "portfolio", utm_campaign: "beranked-rank-01", utm_content: "case" }],
  ["rank-tg-01", { utm_source: "telegram", utm_medium: "community", utm_campaign: "beranked-rank-01", utm_content: "ad01" }],
  ["rank-tg-02", { utm_source: "telegram", utm_medium: "community", utm_campaign: "beranked-rank-01", utm_content: "ad02" }],
  ["rank-tg-03", { utm_source: "telegram", utm_medium: "community", utm_campaign: "beranked-rank-01", utm_content: "ad03" }],
  ["rank-tg-04", { utm_source: "telegram", utm_medium: "community", utm_campaign: "beranked-rank-01", utm_content: "ad04" }],
  ["rank-tg-05", { utm_source: "telegram", utm_medium: "community", utm_campaign: "beranked-rank-01", utm_content: "ad05" }],
] as const;

const COMPARE_MARKERS = [
  [
    "compare-telegram",
    {
      utm_source: "telegram",
      utm_medium: "community",
      utm_campaign: "beranked-compare",
    },
  ],
  [
    "compare-course",
    {
      utm_source: "course",
      utm_medium: "partner",
      utm_campaign: "beranked-compare",
    },
  ],
  [
    "compare-article",
    {
      utm_source: "dsgners",
      utm_medium: "article",
      utm_campaign: "beranked-compare",
    },
  ],
  [
    "compare-share",
    {
      utm_source: "beranked",
      utm_medium: "share",
      utm_campaign: "beranked-compare",
    },
  ],
] as const;
const SLOT_CAMPAIGN = "beranked-slot-p05-202612";
const SLOT_MARKERS = [
  [
    "dsgners-slot",
    {
      utm_source: "dsgners",
      utm_medium: "article",
      utm_campaign: SLOT_CAMPAIGN,
    },
  ],
  [
    "dprofile-slot",
    {
      utm_source: "dprofile",
      utm_medium: "portfolio",
      utm_campaign: SLOT_CAMPAIGN,
    },
  ],
  [
    "behance-slot",
    {
      utm_source: "behance",
      utm_medium: "portfolio",
      utm_campaign: SLOT_CAMPAIGN,
    },
  ],
] as const;

const LOOKBOOK = "beranked-lookbook-p04-202612";
const LOOKBOOK_MARKERS = [
  [
    "dsgners-lookbook",
    { utm_source: "dsgners", utm_medium: "article", utm_campaign: LOOKBOOK },
  ],
  [
    "dprofile-lookbook",
    { utm_source: "dprofile", utm_medium: "portfolio", utm_campaign: LOOKBOOK },
  ],
  [
    "behance-lookbook",
    { utm_source: "behance", utm_medium: "portfolio", utm_campaign: LOOKBOOK },
  ],
  [
    "cyrillicdesign-lookbook",
    {
      utm_source: "cyrillicdesign",
      utm_medium: "community",
      utm_campaign: LOOKBOOK,
    },
  ],
] as const;

export function classifyAcquisition(
  entryUrl: string,
  referrer: string,
): AcquisitionSource {
  try {
    const entry = new URL(entryUrl);
    const placement = placementSource(entry);
    if (placement) return placement;
    for (const [source, marker] of [
      ["dsgners", DSGNERS_ARTICLE],
      ["dsgners", DSGNERS_SEARCH_DIARY],
      ["dsgners", DSGNERS_CONTROL_SEARCH],
      ["dsgners-case-presentation", DSGNERS_CASE_PRESENTATION],
      ["dsgners-uiux-query-selection", DSGNERS_UIUX_QUERY_SELECTION],
      ["dsgners-coffee-tags", DSGNERS_COFFEE_TAGS],
      ["behance", BEHANCE_CASE],
      ["dprofile", DPROFILE_CASE],
      ...(entry.pathname === CASE_TOOL_PATH ? SLOT_MARKERS : []),
      ...(entry.pathname === DESCRIPTION_TOOL_PATH ? SCHEDULE_MARKERS : []),
      ...(entry.pathname === "/" ? COMPARE_MARKERS : []),
      ...(entry.pathname === "/" ? RANK_MARKERS : []),
      ...LOOKBOOK_MARKERS,
    ] as const) {
      if (
        Object.entries(marker).every(
          ([key, value]) =>
            entry.searchParams.getAll(key).length === 1 &&
            entry.searchParams.get(key) === value,
        )
      )
        return source;
    }
    // Use only presence of campaign hints; never retain their values.
    if (
      [...entry.searchParams.keys()].some(
        (key) =>
          /^utm_/i.test(key) ||
          ["gclid", "dclid", "yclid", "msclkid"].includes(key.toLowerCase()),
      )
    )
      return "campaign";
    if (!referrer) return "direct";
    const from = new URL(referrer);
    if (!["http:", "https:"].includes(from.protocol)) return "direct";
    if (from.hostname.toLowerCase() === entry.hostname.toLowerCase())
      return "direct";
    const host = from.hostname.toLowerCase().replace(/^www\./, "");
    const path = from.pathname;
    // A cross-origin referrer commonly contains the origin only.
    if (
      GOOGLE_DOMAINS.has(host) &&
      (path === "/" || /^\/(?:search|webhp|url|imgres)(?:\/|$)/.test(path))
    )
      return "google";
    if (
      YANDEX_DOMAINS.has(host) &&
      (path === "/" ||
        /^\/(?:search|images\/search|video\/search)(?:\/|$)/.test(path))
    )
      return "yandex";
    return "referral";
  } catch {
    return "direct";
  }
}

// Preserve the eight links originally prepared for the first outreach round.
const original = [
  "utm_source=9amdesk&utm_medium=directory&utm_campaign=beranked-tools-202612",
  "utm_source=skillbox&utm_medium=partner&utm_campaign=beranked-compare&utm_content=skillbox",
  "utm_source=janelip&utm_medium=partner&utm_campaign=beranked-compare&utm_content=janelip",
  "utm_source=telegram&utm_medium=community&utm_campaign=beranked-compare&utm_content=pole",
  "utm_source=telegram&utm_medium=community&utm_campaign=beranked-compare&utm_content=mosink",
  "utm_source=telegram&utm_medium=community&utm_campaign=beranked-compare&utm_content=krona",
  "utm_source=telegram&utm_medium=community&utm_campaign=beranked-compare&utm_content=katya",
  "utm_source=telegram&utm_medium=community&utm_campaign=beranked-compare&utm_content=slash",
].map((q) => new URLSearchParams(q));

export function placementLink(source: string, generator = false) {
  if (!placementCodes.some((code) => source === code)) return;
  const path = generator ? "/behance-tag-generator" : "/";
  const url = new URL(path, "https://beranked.domcraft.digital");
  url.search = new URLSearchParams({
    utm_source: "beranked_network",
    utm_medium: "referral",
    utm_campaign: "beranked-outreach",
    utm_content: source,
  }).toString();
  if (!generator) url.hash = "compare";
  return url.href;
}

function placementSource(entry: URL): Placement | undefined {
  const params = entry.searchParams;
  if (!["/", "/behance-tag-generator"].includes(entry.pathname)) return;
  const keys = [...params.keys()].filter((k) => /^utm_/i.test(k));
  if (
    new Set(keys).size !== keys.length ||
    keys.some((k) => k !== k.toLowerCase())
  )
    return;
  const matches = (q: URLSearchParams) =>
    q.size === keys.length && [...q].every(([k, v]) => params.get(k) === v);
  const code = placementCodes.find((s) => s === params.get("utm_content"));
  if (
    code &&
    keys.length === 4 &&
    params.get("utm_source") === "beranked_network" &&
    params.get("utm_medium") === "referral" &&
    params.get("utm_campaign") === "beranked-outreach"
  )
    return code;
  const index = original.findIndex(matches);
  if (index >= 0) return placementCodes[index];
}
