import { BEHANCE_PROJECT_TAG_LIMIT } from "./projectTagHelper";

const HEADERS = {
  ru: "Дата и время;Часовой пояс;Проект (название или собственная ссылка);Точная поисковая фраза;Источник проверки;Режим поиска, сортировка и фильтры;Глубина поиска (число результатов);Позиция или статус;Изменения проекта;Примечания",
  en: "Date and time;Time zone;Project (name or your own URL);Exact search phrase;Check source;Search mode, sorting and filters;Search depth (number of results);Rank or status;Project changes;Notes",
};

function phraseCell(tag: string): string {
  // Keep each phrase on one physical line. Never trim or case-fold the exported text.
  const text = tag.replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, " ");
  // CSV quotes protect field boundaries, but Excel may still evaluate a quoted
  // formula. Check a separate normalized copy for full-width operators hidden
  // behind spaces, bidi controls, BOMs, zero-width characters or variation selectors.
  const probe = text.normalize("NFKC").replace(/^[\p{White_Space}\p{Cf}\p{Default_Ignorable_Code_Point}]+/u, "");
  if (!probe) throw new RangeError("Empty search phrase");
  const prefix = /^[=+@\u2010\u2212-]/u.test(probe) ? "'" : "";
  return `"${prefix}${text.replaceAll('"', '""')}"`;
}

export function tagGeneratorCsv(tags: readonly string[], isEn: boolean): string {
  if (tags.length < 1 || tags.length > BEHANCE_PROJECT_TAG_LIMIT) {
    throw new RangeError("Expected 1–10 search phrases");
  }
  const header = isEn ? HEADERS.en : HEADERS.ru;
  const rows = Array.from(tags, tag => `;;;${phraseCell(tag)};;;;;;`);
  return `\uFEFF${header}\r\n${rows.join("\r\n")}\r\n`;
}

/** True means the browser received a download request. It cannot confirm a disk write. */
export function downloadTagJournal(tags: readonly string[], isEn: boolean): boolean {
  try {
    const link = document.createElement("a");
    if (!("download" in link) || typeof URL.revokeObjectURL !== "function") return false;
    const blob = new Blob([tagGeneratorCsv(tags, isEn)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    let clicked = false;
    try {
      link.href = url;
      link.download = `behance-rank-check-journal-${isEn ? "en" : "ru"}.csv`;
      document.body.appendChild(link);
      link.click();
      clicked = true;
    } finally {
      link.remove();
      // Let the browser consume the URL before releasing it.
      if (clicked) setTimeout(() => URL.revokeObjectURL(url), 1000);
      else URL.revokeObjectURL(url);
    }
    return true;
  } catch {
    return false;
  }
}
