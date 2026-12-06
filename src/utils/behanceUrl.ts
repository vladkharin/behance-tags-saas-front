/** Match public project links, rather than a Behance-looking substring in any URL. */
export function isBehanceProjectUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" &&
      ["behance.net", "www.behance.net"].includes(url.hostname.toLowerCase()) &&
      !url.username && !url.password && !url.port &&
      /^\/gallery\/[1-9]\d*(?:\/|$)/.test(url.pathname);
  } catch {
    return false;
  }
}
