import { classifyAcquisition } from "./sourceAttribution";
const campaigns = {
  "behance-stats-20261210": "dsgners-stats",
  "behance-search-diary-20261212": "dsgners-diary",
  "behance-control-search-20261213": "dsgners-control",
} as const;
const directories = ["unikist", "product-radar", "toools"];
const reviews = { cover: "telegram-cover", manual: "telegram-review" } as const;

export function reviewSource(params: URLSearchParams) {
  const name = params.get("utm_campaign");
  if (
    params.get("utm_source") === "telegram" &&
    params.get("utm_medium") === "review" &&
    ["utm_source", "utm_medium", "utm_campaign"].every(
      (key) => params.getAll(key).length === 1,
    ) &&
    name &&
    Object.hasOwn(reviews, name)
  )
    return reviews[name as keyof typeof reviews];
}

export function sourceOf(url: URL, referrer: string) {
  const params = url.searchParams;
  const source = classifyAcquisition(url.href, referrer);
  const campaign = params.get("utm_campaign");
  if (source === "dsgners" && campaign && Object.hasOwn(campaigns, campaign))
    return campaigns[campaign as keyof typeof campaigns];
  const review = reviewSource(params);
  if (review) return review;
  const directory = params.get("utm_source");
  if (
    source === "campaign" &&
    directory &&
    directories.includes(directory) &&
    params.getAll("utm_source").length === 1 &&
    params.getAll("utm_medium").length === 1 &&
    params.get("utm_medium") === "directory"
  )
    return directory;
  return source;
}
