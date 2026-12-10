import { describe, expect, it } from "vitest";
import {
  PROJECT_TAG_HELPER_MAX_CHARACTERS,
  PROJECT_TAG_HELPER_MAX_ITEMS,
  prepareProjectTags,
  type ProjectTagDelimiter,
} from "../utils/projectTagHelper";

describe("Local project tag preparation", () => {
  it("keeps multiword phrases and letter case while making every removal inspectable", () => {
    const result = prepareProjectTags("  brand   identity \r\n\nbrand identity\nBrand Identity\nui\tux", "lines");
    expect(result).toEqual({
      ok: true,
      tags: ["brand identity", "Brand Identity", "ui ux"],
      inputCount: 5,
      emptyCount: 1,
      duplicateCount: 1,
      normalizedCount: 2,
      changes: [
        { kind: "whitespace", item: 1, before: "  brand   identity ", after: "brand identity" },
        { kind: "empty", item: 2, before: "" },
        { kind: "duplicate", item: 3, before: "brand identity", duplicateOf: "brand identity" },
        { kind: "whitespace", item: 5, before: "ui\tux", after: "ui ux" },
      ],
      caseVariants: [["brand identity", "Brand Identity"]],
    });
  });

  it("uses only the selected separator and never guesses from spaces or punctuation", () => {
    const phrase = "food, drink; brand identity";
    expect(prepareProjectTags(phrase, "lines")).toMatchObject({ ok: true, tags: [phrase] });
    expect(prepareProjectTags(phrase, "commas")).toMatchObject({ ok: true, tags: ["food", "drink; brand identity"] });
    expect(prepareProjectTags(phrase, "semicolons")).toMatchObject({ ok: true, tags: ["food, drink", "brand identity"] });
  });

  it.each(["commas", "semicolons"] as const)("also treats line breaks as explicit separators in %s mode", delimiter => {
    const separator = delimiter === "commas" ? "," : ";";
    expect(prepareProjectTags(`ui ux${separator}mobile app\r\nbrand identity\rlogo design\nweb design`, delimiter)).toMatchObject({
      ok: true, inputCount: 5, tags: ["ui ux", "mobile app", "brand identity", "logo design", "web design"], emptyCount: 0,
    });
  });

  it("normalizes Unicode spaces without merging case or changing punctuation and accents", () => {
    expect(prepareProjectTags("\u00a0Café\u00a0\u00a0brand\u00a0\nCAFÉ brand\nfood & drink", "lines")).toMatchObject({
      ok: true, tags: ["Café brand", "CAFÉ brand", "food & drink"], caseVariants: [["Café brand", "CAFÉ brand"]],
    });
  });

  it("preserves more than ten entries and does not invent a Behance phrase-length limit", () => {
    const tags = Array.from({ length: 11 }, (_, i) => `multiword phrase ${i}`);
    expect(prepareProjectTags(tags.join("\n"), "lines")).toMatchObject({ ok: true, tags });
    const longPhrase = "a".repeat(PROJECT_TAG_HELPER_MAX_CHARACTERS);
    expect(prepareProjectTags(longPhrase, "lines")).toMatchObject({ ok: true, tags: [longPhrase] });
    expect(prepareProjectTags(longPhrase + "a", "lines")).toEqual({ ok: false, error: "too-long" });
  });

  it("rejects an oversized list completely instead of returning a truncated success", () => {
    const tags = Array.from({ length: PROJECT_TAG_HELPER_MAX_ITEMS }, (_, i) => `tag ${i}`);
    expect(prepareProjectTags(tags.join("\r\n"), "lines")).toMatchObject({ ok: true, tags, inputCount: PROJECT_TAG_HELPER_MAX_ITEMS });
    expect(prepareProjectTags(tags.join("\n") + "\n", "lines")).toEqual({ ok: false, error: "too-many-items" });
  });

  it.each(["", "  \t\r\n  \n", "\u00a0"])("does not report success for an empty list %j", input => {
    expect(prepareProjectTags(input, "lines")).toEqual({ ok: false, error: "empty" });
  });

  it.each(["spaces", "__proto__", "constructor", "toString"])("rejects an unsupported runtime separator %s", delimiter => {
    expect(prepareProjectTags("brand identity", delimiter as ProjectTagDelimiter)).toEqual({ ok: false, error: "invalid-delimiter" });
  });
});
