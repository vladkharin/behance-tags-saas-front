// Fixed codes only. No raw campaign values or referring URLs in the counters.
// Keep the platform/placement pairs in sync with events/video-source.ts.
export const platforms = {
  youtube: "YouTube",
  substack: "Substack",
  rutube: "RUTUBE",
  dsgners: "Dsgners",
  vimeo: "Vimeo",
  dailymotion: "Dailymotion",
  tumblr: "Tumblr",
  x: "X",
  reddit: "Reddit",
  threads: "Threads",
  pinterest: "Pinterest",
  linkedin: "LinkedIn",
  instagram: "Instagram",
  vk: "VK",
  telegram: "Telegram",
  tenchat: "TenChat",
  bluesky: "Bluesky",
  tiktok: "TikTok",
  medium: "Medium",
  blogger: "Blogger",
  beehiiv: "beehiiv",
  dribbble: "Dribbble",
  flipboard: "Flipboard",
  mastodon: "Mastodon",
};
export const pickerPath = "/behance-tag-generator";
type Platform = keyof typeof platforms;
export function placement(key: string) {
  const [type, site, item, ...extra] = key.split("/");
  if (
    type !== "video" ||
    !Object.hasOwn(platforms, site) ||
    extra.length ||
    !(
      ["bakery26-ru", "bakery26-en", "bakery26", "ref"].includes(item) ||
      (site === "youtube" && item === "profile")
    )
  )
    return;
  return { site: site as Platform, item };
}

const domains: Record<string, Platform> = {
  "youtube.com": "youtube",
  "youtu.be": "youtube",
  "substack.com": "substack",
  "rutube.ru": "rutube",
  "dsgners.ru": "dsgners",
  "vimeo.com": "vimeo",
  "dailymotion.com": "dailymotion",
  "tumblr.com": "tumblr",
  "x.com": "x",
  "twitter.com": "x",
  "t.co": "x",
  "reddit.com": "reddit",
  "threads.net": "threads",
  "threads.com": "threads",
  "instagram.com": "instagram",
  "tiktok.com": "tiktok",
  "linkedin.com": "linkedin",
  "pinterest.com": "pinterest",
  "bsky.app": "bluesky",
};

export function videoSource(url: URL, referrer: string) {
  if (url.pathname !== pickerPath || url.searchParams.has("beranked_qa"))
    return;
  const p = url.searchParams;
  const keys = [...p.keys()].filter((k) => /^utm_/i.test(k));
  if (!keys.length) {
    if (!referrer) return;
    try {
      const from = new URL(referrer);
      if (!["http:", "https:"].includes(from.protocol)) return;
      for (const [domain, site] of Object.entries(domains))
        if (from.hostname === domain || from.hostname.endsWith("." + domain))
          return "video/" + site + "/ref";
    } catch {
      return;
    }
    return;
  }
  if (
    keys.some(
      (k) =>
        !["utm_source", "utm_medium", "utm_campaign", "utm_content"].includes(
          k,
        ),
    ) ||
    new Set(keys).size !== keys.length ||
    p.get("utm_medium") !== "social"
  )
    return;
  const site = p.get("utm_source");
  if (!site || !Object.hasOwn(platforms, site)) return;
  const campaign = p.get("utm_campaign");
  const lang = p.get("utm_content");
  if (campaign === "br-portfolio-01" && site === "youtube" && lang === null)
    return "video/youtube/profile";
  if (
    campaign !== "br-bakery-202612" ||
    (lang !== null && lang !== "ru" && lang !== "en")
  )
    return;
  return "video/" + site + "/bakery26" + (lang ? "-" + lang : "");
}
