// Frozen v1 client for compatibility tests only. Never import from the app.
import { ACQUISITION_SOURCES, classifyAcquisition, type AcquisitionSource } from "../../services/sourceAttribution";

const key = "beranked:entry:v1";
const expiry = 30 * 60_000;
const campaigns = {
  "behance-stats-20261210": "dsgners-stats",
  "behance-search-diary-20261212": "dsgners-diary",
  "behance-control-search-20261213": "dsgners-control",
} as const;
const directories = ["unikist", "product-radar", "toools"];
const reviews = { cover: "telegram-cover", manual: "telegram-review" } as const;

export function reviewSource(params: URLSearchParams) {
  const name = params.get("utm_campaign");
  if (params.get("utm_source") === "telegram" && params.get("utm_medium") === "review" &&
      ["utm_source", "utm_medium", "utm_campaign"].every(key => params.getAll(key).length === 1) &&
      name && Object.hasOwn(reviews, name)) return reviews[name as keyof typeof reviews];
}

const allowed = new Set<string>([...ACQUISITION_SOURCES, ...Object.values(campaigns), ...directories, ...Object.values(reviews)]);
interface Entry {
  visitorId: string;
  entryId: string;
  entrySource: string;
  started: number;
}
let current: Entry | undefined;
let lastMarker: string | undefined;

function sourceOf(url: URL, referrer: string) {
  const params = url.searchParams;
  const source = classifyAcquisition(url.href, referrer);
  const campaign = params.get("utm_campaign");
  if (source === "dsgners" && campaign && Object.hasOwn(campaigns, campaign))
    return campaigns[campaign as keyof typeof campaigns];
  const review = reviewSource(params);
  if (review) return review;
  const directory = params.get("utm_source");
  if (source === "campaign" && directory && directories.includes(directory) &&
      params.getAll("utm_source").length === 1 && params.getAll("utm_medium").length === 1 &&
      params.get("utm_medium") === "directory") return directory;
  return source;
}

function readEntry(visitorId: string, now: number): Entry | undefined {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) || "null") as Entry | null;
    if (value?.visitorId === visitorId && typeof value.entryId === "string" &&
        /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value.entryId) &&
        allowed.has(value.entrySource) && Number.isSafeInteger(value.started) &&
        value.started <= now && now - value.started < expiry) return value;
  } catch { /* A blocked store only shortens attribution to the current document. */ }
}

// Separate from the 30-day first touch. Only fixed labels and random IDs leave the tab.
export function entryFor(touch: {visitorId:string; source:AcquisitionSource}) {
  const {visitorId} = touch;
  const url = new URL(window.location.href);
  const now = Date.now();
  const marked = [...url.searchParams.keys()].some(k=>/^utm_|^(gclid|yclid|msclkid|fbclid)$/i.test(k));
  const source = sourceOf(url, current ? "" : document.referrer);
  const marker = marked ? source : undefined;
  if (!current || current.visitorId !== visitorId || now - current.started >= expiry ||
      now < current.started || (marked && marker !== lastMarker)) {
    const saved = readEntry(visitorId, now);
    const navigation = typeof performance.getEntriesByType === "function"
      ? performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined : undefined;
    const restore = !current && (navigation?.type === "reload" || navigation?.type === "back_forward");
    const internal = !marked && source === "direct" &&
      (url.pathname === "/auth" || (!!document.referrer && document.referrer.startsWith(url.origin + "/")));
    current = saved && ((restore && (!marked || source === saved.entrySource)) || internal)
      ? saved
      : {visitorId,entryId:crypto.randomUUID(),entrySource:source,started:now};
    try { sessionStorage.setItem(key,JSON.stringify(current)); } catch { /* In-memory only. */ }
  }
  lastMarker = marker;
  return {entryId:current.entryId, entrySource:current.entrySource};
}

export function registrationEntry(visitorId?:string) {
  if (!visitorId) return {};
  const e = current?.visitorId === visitorId ? current : readEntry(visitorId, Date.now());
  return e && Date.now() - e.started < expiry ? {entryId:e.entryId} : {};
}
