import { describe, expect, it } from "vitest";
import { compareTopics, type Study } from "../utils/compareTopics";

const own: Study = {
  title: "Linea — упаковка кофе", field: "Packaging", tags: ["packaging design", "coffee", "label design"],
};
const sample: Study[] = [
  { title: "Ocha — пакеты кофе", field: "Packaging", tags: ["coffee packaging", "coffee", "illustration"] },
  { title: "Koyu — этикетки кофе", field: "Упаковка", tags: ["label design", "coffee packaging", "typography"] },
  { title: "Sabi — упаковка чая", field: "Packaging", tags: ["packaging design", "tea", "illustration"] },
];
const blank: Study = { title: "Studio One", field: "", tags: [] };

describe("compareTopics", () => {
  it.each([false, true])("counts comparable projects and suggests one supported phrase (English %s)", en => {
    const data = structuredClone({ own, others: sample });
    const result = compareTopics(data.own, data.others, en);
    expect(data).toEqual({ own, others: sample });
    expect(result.included).toEqual([0, 1, 2]);
    expect(result.matches.map(m => m.index)).toEqual([0, 1, 2]);
    expect(result.matches.map(m => m.overlap)).toEqual([["coffee"], ["label design"], ["packaging design"]]);
    expect(result.rows).toEqual([
      { tag: "coffee packaging", count: 2, indices: [0, 1], mine: false },
      { tag: "illustration", count: 2, indices: [0, 2], mine: false },
      { tag: "coffee", count: 1, indices: [0], mine: true },
      { tag: "label design", count: 1, indices: [1], mine: true },
      { tag: "packaging design", count: 1, indices: [2], mine: true },
      { tag: "tea", count: 1, indices: [2], mine: false },
      { tag: "typography", count: 1, indices: [1], mine: false },
    ]);
    expect(result.suggestion.tag).toBe("coffee packaging");
    expect(result.suggestion.text).toContain(en ? "2 of 3" : "2 из 3");
    expect(result.suggestion.text).toContain(en ? "If " : "Если ");
    expect(result.suggestion.text).not.toMatch(/ranking|guarantee|продвижени|гарант|топ-/i);
  });

  it.each([
    ["Упаковка", "Packaging Design"], ["Дизайн упаковки", "Packaging"],
    ["Брендинг", "Branding"], ["Айдентика", "Brand identity"],
    ["Графический дизайн", "Graphic Design"], ["Веб-дизайн", "Web Design"],
    ["UI / UX", "UX/UI design"], ["Дизайн интерфейсов", "UI/UX"],
    ["Моушн-дизайн", "Motion Graphics"], ["Дизайн интерьера", "Interior design"],
    ["Фотография", "Photography"], ["Предметная съёмка", "Product photography"],
    ["Редакционный дизайн", "Editorial design"], ["Архитектура", "Architecture"],
  ])("matches a creative field in both directions: %s and %s", (ru, en) => {
    for (const [a, b] of [[ru, en], [en, ru]]) {
      const result = compareTopics({ ...blank, field: "A, " + a + ", " + a }, [{ ...blank, field: "B，" + b }], false);
      expect(result.included).toEqual([0]);
      expect(result.matches[0].fields).toEqual([a.toLowerCase()]);
      expect(result.matches[0].reason).toContain(a.toLowerCase());
    }
  });

  it("counts a tag once per project using NFKC, whitespace and case, preserving phrase boundaries", () => {
    const source = { ...blank, tags: ["ＰＡＣＫＡＧＩＮＧ\u00a0  Design", "UI/UX", "Café"] };
    const other = { ...blank, tags: [
      "packaging design", " PACKAGING\nDESIGN ", "packaging-design", "design packaging",
      "ui ux", "UI/UX", "UX/UI", "Cafe\u0301", "cafe", " ",
    ] };
    const { rows, matches } = compareTopics(source, [other], true);
    expect(matches[0].overlap).toEqual(["packaging design", "ui/ux", "café"]);
    expect(matches[0].reason).toContain("packaging design");
    expect(rows).toHaveLength(8);
    expect(rows.every(row => row.count === 1 && row.indices.length === 1)).toBe(true);
    expect(rows.filter(row => row.mine).map(row => row.tag)).toEqual(["café", "packaging design", "ui/ux"]);
    for (const text of ["packaging-design", "design packaging", "ui ux", "ux/ui", "cafe"]) {
      expect(rows.find(row => row.tag === text)?.mine).toBe(false);
    }
  });

  it.each(["Figma", "design", "дизайн", "Illustration", "Иллюстрация", "Photoshop", "фотошоп", "Blender", "minimalism", "Graphic Design"])(
    "does not infer comparability from the generic tag %s alone", tag => {
      const a = { ...own, tags: [tag] };
      const b = { title: "Веб-приложение банка", field: "UX/UI", tags: [tag.toUpperCase()] };
      const result = compareTopics(a, [b], false);
      expect(result.matches[0]).toMatchObject({ related: false, overlap: [tag.toLowerCase()] });
      expect(result.matches[0].reason).toContain(tag.toLowerCase());
      expect(result.included).toEqual([]);
      expect(result.rows).toEqual([]);
      expect(result.suggestion.tag).toBeUndefined();
      expect(result.suggestion.text).toContain("packaging");
    },
  );

  it("uses title evidence across languages when the fields and tags differ", () => {
    const others: Study[] = [
      { title: "Tierra — Coffee Packaging Design", field: "Branding", tags: ["brown"] },
      { title: "Mobile app without packaging", field: "UI/UX", tags: ["Figma"] },
      { title: "Studio — упаковка косметики", field: "Graphic Design", tags: ["brown"] },
    ];
    const result = compareTopics(own, others, true);
    expect(result.included).toEqual([0, 2]);
    expect(result.matches[0].reason).toContain("упаковка");
    expect(result.matches[0].reason).toContain("Packaging");
    expect(result.matches[1].reason).toMatch(/No shared/);
    expect(result.rows).toEqual([{ tag: "brown", count: 2, indices: [0, 2], mine: false }]);
    expect(result.suggestion.tag).toBeUndefined();
  });

  it("does not mistake a common inferred UI tag, tool, style or illustration for a shared project type", () => {
    for (const [a, b] of [
      ["Mobile banking app", "Financial dashboard"], ["Редизайн в Figma", "Cover designed in Figma"],
      ["Иллюстрация для компании", "Event illustration"], ["Minimalist logo", "Minimalist poster"],
      ["New packaging", "I did not design packaging"],
    ]) {
      expect(compareTopics({ ...blank, title: a }, [{ ...blank, title: b }], false).included, a).toEqual([]);
    }
  });

  it("keeps all matches and original indices but excludes unrelated projects from counts and suggestions", () => {
    const outside = { title: "Banking dashboard", field: "UI/UX", tags: ["coffee packaging", "figma", "dashboard"] };
    const result = compareTopics(own, [outside, sample[0], sample[1]], true);
    expect(result.matches.map(m => m.related)).toEqual([false, true, true]);
    expect(result.included).toEqual([1, 2]);
    expect(result.rows[0]).toEqual({ tag: "coffee packaging", count: 2, indices: [1, 2], mine: false });
    expect(result.rows.some(row => row.tag === "dashboard")).toBe(false);
    expect(result.suggestion.text).toContain("2 of 2");
  });

  it("never promotes a frequent unrelated or generic tag over a supported one", () => {
    const others = sample.map(s => ({ ...s, tags: ["mobile banking", "figma", "illustration", ...s.tags] }));
    const result = compareTopics(own, others, true);
    expect(result.rows[0].count).toBe(3);
    expect(result.suggestion.tag).toBe("coffee packaging");
    const noSupport = compareTopics({ ...own, title: "Коробка чая", tags: ["tea"] }, others, false);
    expect(noSupport.suggestion.tag).toBeUndefined();
  });

  it("can establish the subject from the owner's specific tags if a brand name is the only title", () => {
    expect(compareTopics({ ...own, title: "Linea" }, sample, false).suggestion.tag).toBe("coffee packaging");
  });

  it("supports a verbatim Russian deliverable without merging it with English or unrelated phrases", () => {
    const others = sample.slice(0, 2).map(s => ({ ...s, tags: ["упаковка кофе", "упаковка чая"] }));
    const result = compareTopics(own, others, false);
    expect(result.suggestion.tag).toBe("упаковка кофе");
    expect(result.rows.map(row => row.mine)).toEqual([false, false]);
    const excluded = { ...own, title: "Логотип. Не упаковка кофе", tags: ["логотип"] };
    expect(compareTopics(excluded, others, false).suggestion.tag).toBeUndefined();
  });

  it("keeps a full list in replacement mode even if NFKC merges existing spellings for analysis", () => {
    const tags = [...own.tags, "Ｃoffee", "bag", "sticker", "roaster", "grind", "print", "box"];
    expect(compareTopics({ ...own, tags }, sample, true).suggestion.text).toContain("replace");
  });

  it("does not suggest a single occurrence, duplicate in one case or existing tag", () => {
    const once = { ...sample[0], tags: ["COFFEE PACKAGING", "coffee  packaging"] };
    const single = compareTopics(own, [once, sample[2]], true);
    expect(single.suggestion.tag).toBeUndefined();
    expect(single.suggestion.text).toContain("one more");
    const existing = compareTopics({ ...own, tags: [...own.tags, "Coffee　 Packaging"] }, sample, false);
    expect(existing.suggestion.tag).toBeUndefined();
    expect(existing.suggestion.text).toContain("coffee packaging");
    expect(existing.suggestion.text).toContain("у вас");
  });

  it.each([false, true])("offers a replacement at ten tags, not an eleventh tag (English %s)", en => {
    const tags = [...own.tags, "bag", "sticker", "roaster", "grind", "print", "box", "logo"];
    const result = compareTopics({ ...own, tags }, sample, en);
    expect(result.suggestion.tag).toBe("coffee packaging");
    expect(result.suggestion.text).toContain(en ? "replace" : "замените");
    expect(result.suggestion.text).not.toMatch(/add|добав/i);
  });

  it("keeps the selection and ordered rows language-independent", () => {
    const ru = compareTopics(own, sample, false);
    const en = compareTopics(own, sample, true);
    expect(ru.rows).toEqual(en.rows);
    expect(ru.included).toEqual(en.included);
    expect(ru.matches.map(m => m.reason)).not.toEqual(en.matches.map(m => m.reason));
  });

  it("handles absent studies and empty fields without inferring any shared terms", () => {
    const result = compareTopics(blank, [blank], true);
    expect(result.matches).toMatchObject([{ index: 0, overlap: [], fields: [], related: false }]);
    expect(result.suggestion).toEqual({ text: expect.stringContaining("Choose a project") });
    expect(compareTopics(blank, [], false)).toMatchObject({ matches: [], rows: [], included: [] });
  });
});
