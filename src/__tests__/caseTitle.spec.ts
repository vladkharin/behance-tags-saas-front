import { describe, expect, it } from "vitest";
import {
  buildCaseTitles,
  checkBrief,
  cleanTitle,
  isTitleSample,
  localizeBrief,
  titleFields,
  titleLength,
  titleSamples,
  type TitleBrief,
} from "../utils/caseTitle";

const brief = (values: Partial<TitleBrief> = {}): TitleBrief => ({
  brand: "",
  work: "",
  subject: "",
  detail: "",
  language: "ru",
  ...values,
});

const titles = (values: Partial<TitleBrief>) =>
  buildCaseTitles(brief(values)).map(({ text }) => text);

describe("Case title input", () => {
  it.each([
    [{}, "work"],
    [{ work: " \n\t ", brand: "Forma" }, "work"],
    [{ work: "— №!", subject: "Одежда" }, "work"],
    [{ work: "Лукбук" }, "specific"],
    [{ work: "Упаковка кофе", subject: "кофе" }, "specific"],
    [{ work: "Лукбук", subject: "  ЛУКБУК!!! ", detail: "Lookbook" }, "specific"],
    [{ work: "Предметная съёмка", brand: "Предметная съемка" }, "specific"],
    [{ work: "Лукбук", brand: "Форма", detail: "!?…" }, "punctuation"],
    [{ work: "Лукбук", brand: "https://example.test/secret" }, "link"],
    [{ work: "Лукбук", subject: "www.example.test" }, "link"],
    [{ work: "Лукбук", detail: "Имя client@example.test" }, "link"],
  ] as const)("returns a useful reason and no guesses for %o", (values, message) => {
    const input = brief(values);
    expect(checkBrief(input)).toBe(message);
    expect(buildCaseTitles(input)).toEqual([]);
  });

  it("recovers from an incomplete brief as soon as the user supplies a subject", () => {
    const input = brief({ work: "Лукбук" });
    expect(checkBrief(input)).toBe("specific");
    const complete = { ...input, subject: "Уличная одежда" };
    expect(checkBrief(complete)).toBeUndefined();
    expect(titles(complete)).toContain("Лукбук уличной одежды");
  });

  it("normalizes whitespace, decomposed accents and invisible direction overrides", () => {
    expect(cleanTitle(" \uFEFFCaf\u0065\u0301\n\t  de\u200B\u202E   Paris\u2069\u0000 ")).toBe("Café de Paris");
    expect(cleanTitle("\u200e\u200f\t\n")).toBe("");
  });

  it("uses Unicode code points when a browser lacks Intl.Segmenter", () => {
    const original = Object.getOwnPropertyDescriptor(Intl, "Segmenter")!;
    try {
      Object.defineProperty(Intl, "Segmenter", { configurable: true, value: undefined });
      expect(titleLength("  A🎨  ")).toBe(2);
    } finally {
      Object.defineProperty(Intl, "Segmenter", original);
    }
  });

  it("counts graphemes rather than UTF-16 units, including composed emoji", () => {
    expect(titleLength("  A\u0301  ")).toBe(1);
    expect(titleLength("👩🏽‍🎨")).toBe(1);
    expect(titleLength("🇰🇿 — 🎨")).toBe(5);
    expect(titleLength(" \n\t ")).toBe(0);
  });
});

describe("Case title composition", () => {
  it.each([
    [0, "Tierra — дизайн упаковки кофе", "Tierra — Coffee Packaging Design"],
    [1, "Forma — айдентика бренда одежды", "Forma — Fashion Brand Identity"],
    [2, "Linea — мобильное приложение банка", "Linea — Mobile Banking App Design"],
  ] as const)("recognizes sample %i in either language without duplicating terms", (index, ru, en) => {
    const original = titleSamples[index];
    const english = localizeBrief(original, "en");
    expect(titles(original)).toContain(ru);
    expect(titles(english)).toContain(en);
    expect(localizeBrief(english, "ru")).toEqual(original);
    expect(isTitleSample(original)).toBe(true);
    expect(isTitleSample(english)).toBe(true);
    expect(isTitleSample({ ...english, brand: " " + english.brand.toLowerCase() + " " })).toBe(true);
    expect(isTitleSample({ ...english, brand: "Other project" })).toBe(false);
  });

  it("offers a useful set for a lookbook without adding a season, year or supposed results", () => {
    const input = brief({ work: "Лукбук", brand: "Worn", subject: "Уличная одежда" });
    const copy = { ...input };
    expect(titles(input)).toEqual(expect.arrayContaining([
      "Worn — лукбук уличной одежды",
      "Лукбук уличной одежды — Worn",
      "Worn — лукбук",
    ]));
    expect(titles(localizeBrief(input, "en"))).toContain("Worn — Streetwear Lookbook");
    expect(titles(input).join(" ")).not.toMatch(/202\d|SS\d|FW\d|осен|зим|весн|летн|%|рост|продаж/i);
    expect(input).toEqual(copy);
  });

  it("retains custom phrases and acronyms verbatim in both languages", () => {
    const names = { brand: "iD & Co.", work: "XR Labs", subject: "QBit", detail: "R&D" };
    const custom = brief(names);
    expect(localizeBrief(custom, "en")).toEqual({ ...names, language: "en" });
    for (const language of ["ru", "en"] as const) {
      const results = titles({ ...custom, language });
      expect(results).toContain("iD & Co. — XR Labs · QBit");
      expect(results.join(" ")).toContain("R&D");
      expect(results.every(text => text.includes("XR Labs"))).toBe(true);
    }
    expect(titles({ work: "3D-визуализация", brand: "Forma" })).toContain("Forma — 3D-визуализация");
  });

  it("only translates recognized fields and leaves the brand intact", () => {
    const input = brief({ brand: "Кофе", work: "Logo Design", subject: "кофейни", detail: "из коллекции Nº5" });
    expect(localizeBrief(input, "ru")).toEqual({
      ...input, work: "Логотип", subject: "Кофейня",
    });
    expect(localizeBrief(input, "en")).toEqual({
      ...input, language: "en", subject: "Coffee Shop",
    });
    expect(titles(input)).toContain("Кофе — логотип кофейни");
  });

  it("keeps the subject and type distinct and does not invent a missing client or detail", () => {
    const input = brief({ work: "Дизайн упаковки", subject: "Кофе" });
    expect(titles(input)).toContain("Дизайн упаковки кофе");
    expect(titles(input).join(" ")).not.toMatch(/Tierra|Forma|Linea|иллюстрац/i);
    const onlyDetail = titles({ work: "Дашборд", detail: "Визуализация данных" });
    expect(onlyDetail.length).toBeGreaterThan(0);
    for (const result of onlyDetail) {
      expect(result).toContain("Дашборд");
      expect(result).toContain("Визуализация данных");
      expect(result).not.toContain("аналитики");
    }
  });

  it("avoids echoing exact phrase boundaries already included in free-form work", () => {
    const base = { work: "Упаковка кофе", brand: "Tierra" };
    expect(titles({ ...base, subject: "КОФЕ" })).toEqual(titles(base));
    expect(titles({ ...base, detail: "Кофе" })).toEqual(titles(base));
  });

  it("deduplicates whole phrases across fields without confusing Art and Cart", () => {
    const input = { work: "Cart", brand: "Art", subject: "art", detail: "Cart!" };
    expect(titles(input)).toEqual(["Art — Cart", "Cart — Art"]);
    expect(titles({ work: "Лукбук", brand: "Café", detail: "CAFE\u0301" })).toEqual(
      titles({ work: "Лукбук", brand: "Café" }),
    );
  });

  it("round-trips the catalog and generates distinct nonempty variants without changing the source", () => {
    for (const field of ["work", "subject", "detail"] as const) {
      for (const [ru, en] of titleFields[field]) {
        const input = brief({ brand: "Test Brand", work: "Плакат", [field]: ru });
        const english = localizeBrief(input, "en");
        expect(english[field]).toBe(en);
        expect(localizeBrief(english, "ru")).toEqual(input);
        for (const source of [input, english]) {
          const values = titles(Object.freeze(source));
          expect(values.length).toBeGreaterThan(0);
          expect(values).toEqual(titles(source));
          expect(new Set(values).size).toBe(values.length);
          for (const value of values) {
            expect(value).toBe(cleanTitle(value));
            expect(value).not.toMatch(/^[-—·/]|[-—·/]$|undefined|null/);
          }
        }
      }
    }
  });
});
