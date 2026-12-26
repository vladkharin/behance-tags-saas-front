import { hasInteraction } from "./interaction";
import { videoSource, placement } from "./videoSource";
import { readLocalStorage, writeLocalStorage } from "../utils/browserStorage";
import {
  classifyAcquisition,
  type AcquisitionSource,
} from "./sourceAttribution";

export const consentKey = "beranked:google-analytics:v1";
const measurement = "G-VDYBRWBHQK";
const origin = "https://beranked.domcraft.digital";
export type ConsentChoice = "yes" | "no";
let deniedThisSession = false;
export function consentChoice() {
  if (deniedThisSession) return "no";
  const value = readLocalStorage(consentKey);
  return value === "yes" || value === "no" ? value : null;
}

// Only known public URLs, never user slugs, auth URLs, hashes or search terms.
const pages = new Set<string>([
  "/",
  "/tags",
  "/behance-tag-generator",
  "/behance-title-generator",
  "/behance-description-generator",
  "/behance-cover-checker",
  "/behance-project-audit",
  "/behance-competitor-analysis",
  "/guides",
  "/plans",
  "/help",
  "/tags/ui-ux-design",
  "/tags/branding-identity",
  "/tags/3d-motion-graphics",
  "/tags/web-design-landing",
  "/tags/packaging-label",
  "/guides/kak-pravilno-podbirat-tegi-na-behance",
  "/guides/kak-vyvesti-kejs-v-top-poiska-behance",
  "/guides/5-oshibok-v-tegakh-iz-za-kotorykh-kejs-ne-vidyat",
  "/guides/algoritmy-poiska-i-rekomendatsij-behance",
  "/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty",
  "/guides/analiz-konkurentov-na-behance-cherez-tegi",
  "/guides/statistika-behance-i-pozicii-po-tegam",
  "/demo",
]);
export function publicGooglePage() {
  try {
    const url = new URL(location.href);
    return (
      url.origin === origin &&
      pages.has(url.pathname) &&
      !url.searchParams.has("beranked_qa") &&
      !localStorage.getItem("token") &&
      localStorage.getItem("isAdmin") !== "true" &&
      localStorage.getItem("beranked:analytics-excluded") !== "1" &&
      !navigator.webdriver &&
      !/bot\b|spider|crawler|headless|lighthouse|prerender|preview|telegrambot|google-inspectiontool|googleother|playwright|puppeteer|slurp|facebookexternalhit/i.test(
        navigator.userAgent,
      )
    );
  } catch {
    return false;
  }
}

let frame: HTMLIFrameElement | undefined;
let lastView = "";
let video: string | undefined;
type Payload = Record<string, string | number | boolean>;
type TagWindow = Window & { dataLayer?: unknown[] };
let queue: Array<[string, Payload]> = [];
let tag: ((...args: unknown[]) => void) | undefined;

export function stopGoogle() {
  frame?.remove();
  frame = undefined;
  tag = undefined;
  lastView = "";
  video = undefined;
  queue = [];
}

export function saveChoice(value: ConsentChoice) {
  const saved = writeLocalStorage(consentKey, value);
  deniedThisSession = !saved && value === "no";
  if (value === "no") {
    stopGoogle();
    // Only the two host-only cookies of this property.
    for (const key of ["_ga", "_ga_VDYBRWBHQK"]) {
      try {
        document.cookie = key + "=; Max-Age=0; Path=/; Secure; SameSite=Lax";
      } catch {
        /* Cookies can be unavailable. */
      }
    }
  }
  window.dispatchEvent(new Event("br-consent"));
  return saved;
}

function allowed() {
  return hasInteraction() && publicGooglePage() && consentChoice() === "yes";
}

function start() {
  // Keep the tag's document and history separate from the SPA, including private routes.
  const node = document.createElement("iframe");
  node.hidden = true;
  node.title = "Google Analytics";
  node.referrerPolicy = "no-referrer";
  node.src = "/_br/measure.html";
  frame = node;
  node.onerror = () => {
    if (frame === node) stopGoogle();
  };
  node.onload = () => {
    if (frame !== node) return;
    if (!allowed()) {
      stopGoogle();
      return;
    }
    const target = node.contentWindow as TagWindow | null;
    if (
      !target ||
      !node.contentDocument?.querySelector('meta[name="br-metrics"]')
    ) {
      stopGoogle();
      return;
    }
    target.dataLayer = [];
    // gtag.js expects an Arguments object in the data layer.
    tag = function () {
      // eslint-disable-next-line prefer-rest-params -- required gtag queue format
      target.dataLayer?.push(arguments);
    };
    tag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    const settings = {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_domain: "none",
      cookie_expires: 2592000,
      cookie_update: false,
      page_referrer: "",
      page_location: origin + location.pathname,
      page_title: "BeRanked",
    };
    // This frame has one destination. Suppress the frame's own page_view
    // before gtag initializes, including when config is processed later.
    tag("set", settings);
    tag("js", new Date());
    tag("config", measurement, { ...settings });
    const script = target.document.createElement("script");
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + measurement;
    target.document.head.appendChild(script);
    for (const [name, params] of queue) tag("event", name, params);
    queue = [];
  };
  document.body.appendChild(node);
}

function send(name: string, params: Payload) {
  if (!allowed()) {
    stopGoogle();
    return;
  }
  if (!frame) start();
  if (tag) tag("event", name, params);
  else if (queue.length < 30) queue.push([name, params]);
}

function campaign(source: AcquisitionSource): Payload {
  if (source === "direct") return {};
  const placement = source.startsWith("site-");
  return {
    campaign_source: source,
    campaign_medium: ["google", "yandex"].includes(source)
      ? "organic"
      : "referral",
    ...(placement
      ? { campaign_name: "beranked-outreach", campaign_content: source }
      : {}),
  };
}

export function googleView() {
  try {
    if (!allowed()) {
      stopGoogle();
      return;
    }
    if (document.visibilityState !== "visible") return;
    const source = classifyAcquisition(location.href, document.referrer);
    const path = location.pathname;
    const nextVideo = videoSource(new URL(location.href), document.referrer);
    const key = path + "|" + source + "|" + (nextVideo ?? "");
    if (lastView === key) return;
    video = nextVideo;
    const link = video && placement(video);
    const tagged =
      source !== "direct" &&
      source !== "referral" &&
      source !== "google" &&
      source !== "yandex";
    send("page_view", {
      page_location: origin + path,
      page_title: "BeRanked " + path,
      page_referrer: "",
      ...(link
        ? {
            campaign_source: link.site,
            campaign_medium: link.item === "ref" ? "referral" : "social",
            ...(link.item !== "ref"
              ? {
                  campaign_name:
                    link.item === "profile"
                      ? "br-portfolio-01"
                      : "br-bakery-202612",
                  campaign_content: link.item,
                }
              : {}),
          }
        : !lastView || tagged
          ? campaign(source)
          : {}),
    });
    lastView = key;
  } catch {
    stopGoogle();
  }
}

// Called only after the existing event validators and first-party deduplication.
export function googleAction(path: string, action: string, mode?: string) {
  try {
    if (
      !allowed() ||
      path !== location.pathname ||
      !lastView ||
      document.visibilityState !== "visible"
    )
      return;
    if (
      !/^(?:cta|tag_helper|tag_generator|case_tool)_[a-z_]{1,34}$/.test(action)
    )
      return;
    if (mode && !["example", "custom", "description", "manual"].includes(mode))
      return;
    send(action, {
      page_location: origin + path,
      page_referrer: "",
      page_title: "BeRanked " + path,
      ...(mode ? { usage_mode: mode } : {}),
      ...(video && lastView.startsWith(path + "|")
        ? { video_source: video }
        : {}),
    });
  } catch {
    /* Analytics failures cannot block a tool or navigation. */
  }
}
