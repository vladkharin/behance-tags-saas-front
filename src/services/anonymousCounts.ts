import { countedPages } from "./countedPages";
import { sourceOf } from "./entry";
import { readLocalStorage } from "../utils/browserStorage";

const pages = new Set<string>(countedPages);
const hosts = new Map([
  ["t.me", "telegram"],
  ["telegram.me", "telegram"],
  ["telegram.org", "telegram"],
  ["behance.net", "behance"],
  ["dprofile.ru", "dprofile"],
  ["dsgners.ru", "dsgners"],
  ["vk.com", "vk"],
  ["vk.ru", "vk"],
  ["pinterest.com", "pinterest"],
  ["pinterest.ru", "pinterest"],
  ["youtube.com", "youtube"],
  ["youtu.be", "youtube"],
  ["linkedin.com", "linkedin"],
  ["reddit.com", "reddit"],
  ["bing.com", "bing"],
  ["duckduckgo.com", "duckduckgo"],
  ["instagram.com", "instagram"],
  ["facebook.com", "facebook"],
]);
const channels = new Set([...hosts.values(), "google", "yandex"]);
export function entranceSource(url: URL, referrer: string) {
  const code = sourceOf(url, referrer);
  if (code === "campaign") {
    const tags = url.searchParams.getAll("utm_source");
    if (tags.length === 1 && channels.has(tags[0].toLowerCase()))
      return tags[0].toLowerCase();
  }
  if (code === "referral" || (code === "direct" && referrer)) {
    try {
      const from = new URL(referrer);
      if (from.origin === url.origin) return "internal";
      if (!["https:", "http:"].includes(from.protocol)) return "other";
      for (const [domain, category] of hosts) {
        if (from.hostname === domain || from.hostname.endsWith("." + domain))
          return category;
      }
    } catch {
      return "other";
    }
  }
  return code;
}

// Delete only the two deprecated acquisition keys. Never read or transmit their values.
export function retireLegacyKeys() {
  try {
    localStorage.removeItem("beranked:acquisition:v2");
  } catch {
    /* blocked */
  }
  try {
    sessionStorage.removeItem("beranked:entry:v1");
  } catch {
    /* blocked */
  }
}

// Document-local state only. Changing a fragment, a form field, tab visibility
// or a consent setting must not create another view. A → B → A is three views.
let route: string | undefined;
let initial = true;
let counted = false;
const actions = new Set<string>();

function viewBucket() {
  if (!initial) return { metric: "navigate", source: "-" };
  const nav = performance.getEntriesByType?.("navigation")[0] as
    | PerformanceNavigationTiming
    | undefined;
  if (nav?.type === "reload") return { metric: "reload", source: "-" };
  if (nav?.type === "back_forward") return { metric: "navigate", source: "-" };
  const source = entranceSource(
    new URL(window.location.href),
    document.referrer,
  );
  return source === "internal"
    ? { metric: "navigate", source: "-" }
    : { metric: "entry", source };
}

export async function observe(
  path: string,
  internal: boolean,
  action?: string,
  onAction?: () => void,
) {
  try {
    if (route !== path && !action) {
      // Ignore a hidden tab opened in the background until its first visible page.
      if (route !== undefined) initial = false;
      route = path;
      counted = false;
      actions.clear();
    }
    if (
      !pages.has(path) ||
      internal ||
      navigator.webdriver ||
      new URL(window.location.href).searchParams.has("beranked_qa") ||
      readLocalStorage("isAdmin") === "true" ||
      document.visibilityState !== "visible"
    )
      return;
    if (action) {
      if (actions.has(path + ":" + action)) return;
      actions.add(path + ":" + action);
      onAction?.();
    } else {
      if (counted) return;
      counted = true;
    }
    const data = action ? { metric: action, source: "-" } : viewBucket();
    // Do not use the authenticated axios instance. No cookies, bearer, full URL,
    // free-form campaign values or background retries, even on a slow navigation.
    await fetch("/api/events/count", {
      method: "POST",
      mode: "same-origin",
      credentials: "omit",
      referrerPolicy: "origin",
      redirect: "error",
      cache: "no-store",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path, ...data }),
    });
  } catch {
    /* Counting cannot block user actions. */
  }
}

export function restoredPage() {
  initial = false;
  counted = false;
  actions.clear();
}
