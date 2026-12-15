import { describe, expect, it } from "vitest";
import {
  adjustTags, blank, compareSheet, comparisonText, localDate, readEntry, sampleSheet,
  searchGuide, startSheet, validateSheet, type Entry, type Sheet,
} from "../utils/competitorAnalysis";

const today = "2026-03-01";
const gallery = "https://www.behance.net/gallery/";
const owner: Entry = {
  title: "Luna — coffee packaging", field: "Packaging", url: gallery + "123456/Luna",
  tags: "packaging design, coffee", date: today,
};
const reference: Entry = {
  title: "Aster — coffee bag", field: "Packaging", url: gallery + "222222/Aster",
  tags: "coffee packaging, coffee, typography", date: "2026-02-27",
};
const second: Entry = {
  ...reference, title: "Mar — coffee labels", url: gallery + "333333/Mar",
  date: "2026-02-28", tags: "label design, Coffee Packaging",
};
const sheet = (own: Partial<Entry> = {}, others: Entry[] = [reference]): Sheet => ({
  own: { ...owner, ...own }, others, sample: false,
});
const validate = (input: Sheet) => validateSheet(input, true, today);
const terms = (count: number) => Array.from({ length: count }, (_, i) => "tag " + (i + 1));

describe("Comparison inputs", () => {
  it("accepts an unpublished owner's draft but requires a public URL and observation date on every reference", () => {
    expect(validate(sheet({ url: "", date: "" }))).toBeNull();
    expect(validate(sheet({ date: "" }))).toMatchObject({ index: 0, key: "date" });
    expect(validate(sheet({}, [{ ...reference, url: "" }]))).toMatchObject({ index: 1, key: "url" });
    expect(validate(sheet({}, [reference, { ...second, date: "" }]))).toMatchObject({ index: 2, key: "date" });
    expect(validate(sheet({ field: "" }, [{ ...reference, tags: "" }]))).toBeNull();
  });

  it("identifies empty or meaningless inputs at the exact project and limits comparisons to one to three references", () => {
    expect(validate(startSheet)).toMatchObject({ index: 0, key: "title" });
    expect(validate(sheet({}, []))).toMatchObject({ index: 1, key: "title" });
    expect(validate(sheet({}, [reference, second, reference, second]))?.message).toContain("one to three");
    expect(validate(sheet({}, [reference, { ...second, title: "🪐" }]))).toMatchObject({ index: 2, key: "title" });
    expect(validate(sheet({ field: " — ", tags: ", # ; " }))).toMatchObject({ index: 0, key: "field" });
    expect(validate(sheet({}, [{ ...reference, tags: "coffee, !!!" }]))).toMatchObject({ index: 1, key: "tags" });
    expect(validate(sheet({ tags: terms(11).join(",") }))).toMatchObject({ index: 0, key: "tags" });
    expect(validate(sheet({ tags: terms(10).join(",") + ", #TAG 1" }))).toBeNull();
    expect(validate(sheet({ tags: "a".repeat(20_001) }))).toMatchObject({ index: 0, key: "tags" });
    expect(validate(sheet({ tags: Array(501).fill("a").join(",") }))).toMatchObject({ index: 0, key: "tags" });
  });

  it("uses the local calendar including midnight and valid leap days", () => {
    expect(localDate(new Date(2026, 0, 1, 0, 1))).toBe("2026-01-01");
    expect(localDate(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
    expect(validate(sheet({ date: "2024-02-29" }))).toBeNull();
    expect(validate(sheet({}, [{ ...reference, date: today }]))).toBeNull();
  });

  it.each(["0000-01-01", "2025-02-29", "2024-02-30", "2026-00-01", "2026-02-00", "2026-03-02",
    "2026-2-2", "2026-02-27T00:00:00Z", " 2024-02-29", "not a date"])("rejects invalid or future day %s", date => {
    expect(validate(sheet({ date }))).toMatchObject({ index: 0, key: "date" });
    expect(validate(sheet({}, [{ ...reference, date }]))).toMatchObject({ index: 1, key: "date" });
  });

  it.each([
    "http://www.behance.net/gallery/12345/Case",
    "https://www.behance.net.example.org/gallery/12345/Case",
    "https://behance.net@example.org/gallery/12345/Case",
    "https://www.bеhance.net/gallery/12345/Case", // Cyrillic е
    "https://www.behance.net:8443/gallery/12345/Case",
    "https://example.org/?url=https://www.behance.net/gallery/12345/Case",
    "https://user:pass@www.behance.net/gallery/12345/Case",
    "https://www.behance.net/profile",
    gallery + "0/Case", gallery + "01234/Case", gallery + "12345/Case/extra",
    gallery + "123\n45/Case", gallery + "12345/../../settings",
  ])("rejects non-project and lookalike links for either author, %s", url => {
    expect(validate(sheet({ url }))).toMatchObject({ index: 0, key: "url" });
    expect(validate(sheet({}, [{ ...reference, url }]))).toMatchObject({ index: 1, key: "url" });
  });

  it("deduplicates by gallery ID across host aliases, slugs, trailing slashes and tracking markers", () => {
    const self = { ...reference, url: " https://BEHANCE.net/gallery/123456/Different/?utm_campaign=x#fragment " };
    const duplicate = { ...second, url: gallery + "222222" };
    expect(validate(sheet({}, [self]))).toMatchObject({ index: 1, key: "url", message: expect.stringMatching(/own project/) });
    expect(validateSheet(sheet({}, [reference, duplicate]), false, today)).toMatchObject({
      index: 2, key: "url", message: expect.stringMatching(/уже есть/),
    });
    expect(validate(sheet({}, [{ ...reference, title: owner.title }]))).toBeNull();
  });

  it("normalizes whitespace, preserves phrases and strips tracking parameters and fragments", () => {
    expect(readEntry({
      ...reference, title: "  Blue   Moon ", field: " Art   Direction ",
      tags: "#Coffee   Shop; coffee shop，Label Design", url: "https://BEHANCE.net/gallery/222222/Aster?src=private#marker",
    })).toEqual({ ...reference, title: "Blue Moon", field: "Art Direction", tags: ["Coffee Shop", "Label Design"] });
    expect(readEntry(blank).url).toBe("");
  });
});

describe("Comparison results and changes", () => {
  it.each([false, true])("labels sample data, links evidence to the right examples and invents no public links (en=%s)", en => {
    const input = sampleSheet(en);
    expect(input.sample).toBe(true);
    expect(validate(input)).toBeNull();
    expect(validate({ ...input, sample: false })).toMatchObject({ index: 1, key: "url" });
    const result = compareSheet(input, en);
    expect(result.included).toEqual([0, 1, 2]);
    expect(result.suggestion.tag).toBe("coffee packaging");
    expect(result.evidence).toMatchObject({ tag: "coffee packaging", count: 2, indices: [0, 1], mine: false });
    const report = comparisonText(result, input.sample, en);
    expect(report).toContain(en ? "Fictional practice exercise" : "Учебные вымышленные работы");
    expect(report).toContain("coffee packaging · 2/3 · № 1, 2");
    expect(report).toContain(searchGuide);
    expect(report).not.toMatch(/\/gallery\/|\d{4}-\d{2}-\d{2}|undefined|NaN/);
  });

  it.each([true, false])("includes manually supplied sources, dates and limitations in the report (en=%s)", en => {
    const input = sheet({ url: owner.url + "?token=private#fragment" }, [reference, second]);
    const result = compareSheet(input, en);
    const report = comparisonText(result, false, en);
    for (const entry of [owner, reference, second]) {
      expect(report).toContain(entry.title);
      expect(report).toContain(entry.url);
      expect(report).toContain(entry.date);
    }
    expect(report).toContain(en ? "Sources have not been independently verified" : "Источники не проверялись сервисом");
    expect(report).toContain(en ? "No live search or ranking forecast" : "Прогноза позиций нет");
    expect(report).toContain("coffee packaging · 2/2 · № 1, 2");
    expect(report).toContain(result.suggestion.text);
    expect(report).toContain(searchGuide);
    expect(report).not.toMatch(/private|fragment|undefined|NaN/);
  });

  it("uses known tag lists for denominators and withholds a suggestion and its evidence if a list is missing", () => {
    const unknown = { ...reference, title: "Nova", url: gallery + "444444/Nova", tags: "" };
    const mixed = compareSheet(sheet({}, [reference, unknown, second]), true);
    expect(mixed.known).toEqual([0, 2]);
    expect(mixed.suggestion.tag).toBeUndefined();
    expect(mixed.evidence).toBeUndefined();
    const report = comparisonText(mixed, false, true);
    expect(report).toContain("coffee packaging · 2/2 · № 1, 3");
    expect(report).toContain("Tags · Unknown");
    expect(report).toContain("A blank list means unknown");
    const noOwnTags = compareSheet(sheet({ tags: "" }, [reference, second]), false);
    expect(noOwnTags.suggestion.tag).toBeUndefined();
    expect(noOwnTags.evidence).toBeUndefined();
    const draft = compareSheet(sheet({ url: "", date: "" }, [unknown]), true);
    expect(draft.known).toEqual([]);
    expect(draft.rows).toEqual([]);
    expect(comparisonText(draft, false, true)).toContain("My draft");
    expect(comparisonText(draft, false, true)).not.toMatch(/0\/0|NaN/);
  });

  it("edits only the owner's tags, preserving the original and all references, and recomputes ownership", () => {
    const input = sheet({}, [reference, second]);
    const before = structuredClone(input);
    const result = compareSheet(input, true);
    expect(result.suggestion.tag).toBe("coffee packaging");
    const changed = adjustTags(input, result.suggestion.tag!);
    expect(input).toEqual(before);
    expect(changed.own).toEqual({ ...owner, tags: owner.tags + ", coffee packaging" });
    expect(changed.others).toEqual(before.others);
    expect(compareSheet(changed, true).rows.find(row => row.tag === "coffee packaging")).toMatchObject({ mine: true, count: 2 });
    expect(adjustTags(changed, "COFFEE PACKAGING")).toBe(changed);
    expect(adjustTags(changed, "ＣＯＦＦＥＥ")).toBe(changed);
  });

  it("requires an explicit valid index to replace one of ten owner tags", () => {
    const ten = terms(10), input = sheet({ tags: ten.join(", ") });
    for (const invalid of [undefined, -1, 10, 0.5, NaN]) expect(adjustTags(input, "coffee", invalid)).toBe(input);
    expect(adjustTags(input, "Tag 2", 4)).toBe(input);
    const changed = adjustTags(input, "coffee", 4);
    expect(readEntry(changed.own).tags).toEqual(ten.map((tag, i) => i === 4 ? "coffee" : tag));
    expect(changed.others).toEqual(input.others);
    expect(validate(changed)).toBeNull();
  });
});
