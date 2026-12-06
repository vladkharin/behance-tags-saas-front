import api from "../api/axios";
export function acquisition(): {
  visitorId?: string;
  acquisitionSource?: string;
} {
  try {
    let visitorId = sessionStorage.getItem("beranked:visitor");
    if (!visitorId) {
      visitorId = crypto.randomUUID();
      sessionStorage.setItem("beranked:visitor", visitorId);
    }
    let source = sessionStorage.getItem("beranked:source");
    if (!source) {
      const host = document.referrer ? new URL(document.referrer).hostname : "";
      source = /(^|\.)google\.[a-z.]+$/.test(host)
        ? "google"
        : /(^|\.)yandex\.(ru|com|by|kz|uz)$/.test(host) || host === "ya.ru"
          ? "yandex"
          : host && host !== location.hostname
            ? "referral"
            : "direct";
      sessionStorage.setItem("beranked:source", source);
    }
    return { visitorId, acquisitionSource: source };
  } catch {
    return {};
  }
}
const sent = new Set<string>();
export async function recordVisit(path: string) {
  try {
    if (
      !/^\/(?:tags(?:\/[a-z0-9-]+)?|guides(?:\/[a-z0-9-]+)?|plans|help|demo|auth)?$/.test(
        path,
      ) ||
      localStorage.getItem("token") ||
      document.visibilityState !== "visible"
    )
      return;
    const data = acquisition();
    if (!data.visitorId || sent.has(path)) return;
    sent.add(path);
    try {
      await api.post("/events/visit", {
        visitorId: data.visitorId,
        path,
        source: data.acquisitionSource,
      });
    } catch {
      sent.delete(path);
    }
  } catch {
    /* Storage restrictions must not affect navigation. */
  }
}
