import ru from "../../public/downloads/behance-rank-check-journal-ru.csv?raw";
import en from "../../public/downloads/behance-rank-check-journal-en.csv?raw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadTagJournal, tagGeneratorCsv } from "../utils/tagGeneratorCsv";

describe("tagGeneratorCsv", () => {
  it.each(["ru", "en"])("matches the %s template byte for byte except for the tag", lang => {
    const template = lang === "en" ? en : ru;
    const csv = tagGeneratorCsv([" UI  Дизайн "], lang === "en");
    expect(csv).toBe(template.replace(";;;;;;;;;", ';;;" UI  Дизайн ";;;;;;'));
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv.split("\r\n")).toHaveLength(3);
  });

  it("preserves order, spaces, duplicates and case at the ten-tag boundary", () => {
    const tags = Object.freeze(["Ui", "ui", "Ui", "3D", "UX", "C++", "a@b", "A=B", "A-B", " mobile  UI "]);
    expect(tagGeneratorCsv(tags, true).split("\r\n").slice(1)).toEqual([
      ...tags.map(tag => `;;;"${tag}";;;;;;`), "",
    ]);
  });

  it("quotes delimiters and quotes and keeps control characters from creating extra rows", () => {
    const csv = tagGeneratorCsv(['UI";=1,2\r\nDemo\u2028End'], false);
    expect(csv.split("\r\n").slice(1)).toEqual([';;;"UI"";=1,2  Demo End";;;;;;', ""]);
  });

  it.each([
    ["=1", "=1"], ["+1", "+1"], ["-1", "-1"], ["@X", "@X"],
    ["  \u00a0\u200b\ufeff=1", "  \u00a0\u200b\ufeff=1"],
    ["\t\r\n\u0000\u0085+2", "     +2"],
    ["\u200f\u2066\ufe0f＠X", "\u200f\u2066\ufe0f＠X"],
    ["\u3000＝X", "\u3000＝X"], ["\u2060−3", "\u2060−3"],
  ])("neutralizes formula prefixes in %j", (input, output) => {
    expect(tagGeneratorCsv([input], true).split("\r\n")[1]).toBe(`;;;"'${output}";;;;;;`);
  });

  it("rejects empty or oversized lists and missing phrases instead of silently truncating", () => {
    for (const tags of [[], Array(11).fill("UI"), [""], ["UI", " \u200b\t"]]) {
      expect(() => tagGeneratorCsv(tags, false)).toThrow(RangeError);
    }
  });
});

describe("downloadTagJournal", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it.each([true, false])("requests a local CSV and releases the anchor and URL (English %s)", isEn => {
    vi.useFakeTimers();
    const create = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:journal");
    const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const clicked: HTMLAnchorElement[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(this);
    });
    expect(downloadTagJournal(["UX"], isEn)).toBe(true);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ type: "text/csv;charset=utf-8" }));
    expect(clicked).toHaveLength(1);
    const [anchor] = clicked;
    expect(anchor.href).toBe("blob:journal");
    expect(anchor.download).toBe(`behance-rank-check-journal-${isEn ? "en" : "ru"}.csv`);
    expect(anchor.isConnected).toBe(false);
    expect(revoke).not.toHaveBeenCalled();
    vi.runOnlyPendingTimers();
    expect(revoke).toHaveBeenCalledWith("blob:journal");
  });

  it("returns false without leaking resources on a failed click or invalid selection", () => {
    vi.useFakeTimers();
    const create = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:journal");
    const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => { throw new Error("blocked"); });
    expect(downloadTagJournal([], false)).toBe(false);
    expect(create).not.toHaveBeenCalled();
    expect(downloadTagJournal(["UI"], false)).toBe(false);
    expect(document.querySelector('a[href="blob:journal"]')).toBeNull();
    vi.runOnlyPendingTimers();
    expect(revoke).toHaveBeenCalledWith("blob:journal");
  });
});
