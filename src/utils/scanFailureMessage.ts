import type { TFunction } from "i18next";

// Match the complete providerUserError contract. An HTTP code alone does not
// establish the failed stage, whether checks were charged, or the retry state.
const denied403 = "Behance ограничил доступ (HTTP 403). Проверки не списаны. Автоматические повторы этой задачи остановлены.";

export function scanFailureMessage(error: string | null | undefined, t: TFunction): string {
  if (typeof error !== "string" || !error.trim()) return t("dashboard.status.failed");
  switch (error) {
    case `Ошибка при открытии поиска: ${denied403}`:
      return t("dashboard.status.denied403.session");
    case `Ошибка при получении данных проекта: ${denied403}`:
      return t("dashboard.status.denied403.metadata");
    case `Ошибка при проверке позиций: ${denied403}`:
      return t("dashboard.status.denied403.search");
    default:
      // ToastContainer renders this as text. Never use a server string as a translation key.
      return error;
  }
}
