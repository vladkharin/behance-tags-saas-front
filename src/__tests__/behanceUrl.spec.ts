import { describe, expect, it } from "vitest";
import { isBehanceProjectUrl } from "../utils/behanceUrl";
import { copyText } from "../utils/clipboard";

describe("Project URLs", () => {
  it.each(["https://behance.net/gallery/123", "https://www.behance.net/gallery/123/My-Case?tracking=test", " https://www.behance.net/gallery/123/My-Case "])("accepts public project URL %s", value => expect(isBehanceProjectUrl(value)).toBe(true));
  it.each(["https://evil.example/behance.net/gallery/123", "https://behance.net.evil.example/gallery/123", "https://behance.net@evil.example/gallery/123", "https://www.behance.net/user", "http://behance.net/gallery/123", "javascript:alert(1)", "https://behance.net/gallery/no-id"])("rejects non-project URL %s", value => expect(isBehanceProjectUrl(value)).toBe(false));
});
describe("Clipboard availability", () => {
  it("returns failure when the Clipboard API is unavailable", async () => {
    const descriptor = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    Object.defineProperty(navigator, "clipboard", { configurable:true, value: undefined });
    expect(await copyText("tag")).toBe(false);
    if (descriptor) Object.defineProperty(navigator, "clipboard", descriptor);
  });
});
