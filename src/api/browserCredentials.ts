// The production /api gateway strips Cookie and Set-Cookie. Match the page's
// connection pool there only, never on an external or development origin.
export function browserCredentials(url: string): RequestCredentials {
  if (typeof window !== "undefined" && window.location.origin === "https://beranked.domcraft.digital") {
    const target = new URL(url, window.location.origin);
    if (target.origin === window.location.origin && target.pathname.startsWith("/api/")) return "same-origin";
  }
  return "omit";
}
