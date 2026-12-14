import { describe, expect, it } from "vitest";
import { i18n } from "../test/setup";
import { scanFailureMessage } from "../utils/scanFailureMessage";

const session = "Ошибка при открытии поиска: Behance ограничил доступ (HTTP 403). Проверки не списаны. Автоматические повторы этой задачи остановлены.";
const metadata = "Ошибка при получении данных проекта: Behance ограничил доступ (HTTP 403). Проверки не списаны. Автоматические повторы этой задачи остановлены.";
const search = "Ошибка при проверке позиций: Behance ограничил доступ (HTTP 403). Проверки не списаны. Автоматические повторы этой задачи остановлены.";

describe("scanFailureMessage", () => {
  it.each([
    [session, "при открытии поиска", "opening search"],
    [metadata, "при загрузке данных проекта", "loading project data"],
    [search, "при проверке позиций", "checking rankings"],
  ])("localizes the exact provider response %s", (error, ruStage, enStage) => {
    const ru = scanFailureMessage(error, i18n.getFixedT("ru"));
    const en = scanFailureMessage(error, i18n.getFixedT("en"));
    expect(ru.toLowerCase()).toContain(ruStage);
    expect(en.toLowerCase()).toContain(enStage);
    expect(ru).toMatch(/отказ в доступе.*HTTP 403.*Проверки не списаны.*Автоповторы этой задачи остановлены/);
    expect(en).toMatch(/Access denied.*HTTP 403.*No checks were deducted.*Automatic retries for this task have stopped/);
    expect(ru + en).not.toContain("Behance");
  });

  it.each([
    "HTTP 403",
    "Ошибка при получении данных проекта: Behance ограничил доступ (HTTP 403).",
    metadata.replace("403", "401"),
    metadata.replace("доступ (HTTP 403)", "частоту запросов (HTTP 429)"),
    metadata.replace("Проверки не списаны. ", ""),
    metadata.replace("данных проекта", "других данных"),
    metadata + "\n",
    "<b>" + metadata + "</b>",
    "dashboard.status.denied403.search",
    "Недостаточно проверок",
  ])("preserves unrelated or modified text verbatim: %s", error => {
    expect(scanFailureMessage(error, i18n.getFixedT("en"))).toBe(error);
  });

  it.each([null, undefined, "", "   "])("uses the current translated fallback for %s", error => {
    const t = i18n.getFixedT("ru");
    expect(scanFailureMessage(error, t)).toBe(t("dashboard.status.failed"));
  });
});
