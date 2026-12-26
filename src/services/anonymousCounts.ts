import {
  acceptInteraction,
  hasInteraction,
  resetInteraction,
} from "./interaction";
import { videoSource, pickerPath } from "./videoSource";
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
let videoEntry: string | undefined;
const actions = new Set<string>();

// A focused Safari document may report "hidden" even during a trusted click.
// Focus alone is insufficient: a background load must remain uncounted.
// Keep only a public path in memory. A link counts only after the SPA commits it.
let pendingView: string | undefined;
let focusedActionPath: string | undefined;

function clearPendingView() {
  pendingView = undefined;
  focusedActionPath = undefined;
}

function viewConfirmed(path: string) {
  const pending = pendingView;
  clearPendingView();
  return (
    pending === path && window.location.pathname === path && document.hasFocus()
  );
}

const inputs = [
  "click",
  "pointerdown",
  "touchstart",
  "keydown",
  "wheel",
  "input",
] as const;

export function listenForPageUse(
  record: (path: string) => void,
  onFirstUse?: () => void,
) {
  function confirm(event: Event) {
    const path = window.location.pathname;
    const first = !hasInteraction();
    if (
      !pages.has(path) ||
      new URL(location.href).searchParams.has("beranked_qa") ||
      readLocalStorage("isAdmin") === "true" ||
      !acceptInteraction(event)
    )
      return;
    clearPendingView();
    if (first) onFirstUse?.();
    if (!counted || route !== path) {
      pendingView = path;
      record(path);
      clearPendingView();
    }

    // WebKit can keep reporting hidden after the view was confirmed.
    // Permit picker actions only on that same focused page until focus changes.
    if (counted && route === path && path === "/behance-tag-generator")
      focusedActionPath = path;

    // Consume on the next route observation, even if it is a different page.
    // WebKit can defer the route effect long after a click in an occluded window.
    if (
      event.type !== "click" ||
      (event as MouseEvent).shiftKey ||
      !("button" in event) ||
      event.button !== 0 ||
      !(event.target instanceof Element)
    )
      return;
    const link = event.target.closest("a[href]");
    if (
      link instanceof HTMLAnchorElement &&
      link.origin === window.location.origin &&
      !link.hasAttribute("download") &&
      (!link.target || link.target === "_self") &&
      link.pathname !== path &&
      pages.has(link.pathname)
    ) {
      pendingView = link.pathname;
    }
  }

  for (const type of inputs)
    window.addEventListener(type, confirm, { capture: true, passive: true });
  window.addEventListener("blur", clearPendingView);
  window.addEventListener("pagehide", clearPendingView);
  window.addEventListener("pagehide", resetInteraction);
  document.addEventListener("visibilitychange", clearPendingView);
  return () => {
    clearPendingView();
    for (const type of inputs) window.removeEventListener(type, confirm, true);
    window.removeEventListener("blur", clearPendingView);
    window.removeEventListener("pagehide", clearPendingView);
    window.removeEventListener("pagehide", resetInteraction);
    document.removeEventListener("visibilitychange", clearPendingView);
  };
}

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
    const confirmed = action
      ? focusedActionPath === path &&
        route === path &&
        counted &&
        window.location.pathname === path &&
        document.hasFocus()
      : viewConfirmed(path);
    if (route !== path && !action) {
      // Ignore a hidden tab opened in the background until its first visible page.
      if (route !== undefined) initial = false;
      route = path;
      videoEntry = undefined;
      counted = false;
      actions.clear();
    }
    if (
      !pages.has(path) ||
      !hasInteraction() ||
      internal ||
      navigator.webdriver ||
      new URL(window.location.href).searchParams.has("beranked_qa") ||
      readLocalStorage("isAdmin") === "true" ||
      (document.visibilityState !== "visible" && !confirmed)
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
    if (path === pickerPath && window.location.pathname === path) {
      if (data.metric === "entry") {
        videoEntry = videoSource(
          new URL(window.location.href),
          document.referrer,
        );
        if (videoEntry) data.source = videoEntry;
      } else if (
        videoEntry &&
        action?.startsWith("tag-generator/") &&
        action.split("/").length === 3
      ) {
        data.source = videoEntry;
      }
    }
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
      headers: {
        "Content-Type": "application/json",
        "X-BeRanked-Interaction": "1",
      },
      body: JSON.stringify({ path, ...data }),
    });
  } catch {
    /* Counting cannot block user actions. */
  }
}

export function restoredPage() {
  resetInteraction();
  videoEntry = undefined;
  clearPendingView();
  initial = false;
  counted = false;
  actions.clear();
}
