import { initialLanguage, normalizeLanguage } from "./language";

// Only describe the failure. A missing response does not imply a failed write.
export function getNetworkMessage(error: unknown, language?: string): string | null {
  if (!error || typeof error !== "object") return null;
  const { code, name, response } = error as {
    code?: string;
    name?: string;
    response?: { status?: number };
  };
  if (code === "ERR_CANCELED" || name === "AbortError") return null;
  const english = (normalizeLanguage(language) ?? initialLanguage()) === "en";
  const status = response?.status;
  if (status === 408 || status === 504 || (!response && (code === "ECONNABORTED" || code === "ETIMEDOUT" || name === "TimeoutError"))) {
    return english ? "The server took too long to respond." : "Сервер не ответил вовремя.";
  }
  if (status && status >= 500 && status < 600) {
    return english ? "BeRanked is temporarily unavailable." : "BeRanked временно недоступен.";
  }
  if (!response && code === "ERR_NETWORK") {
    return english ? "Can't reach BeRanked. Check your connection." : "Не удалось связаться с BeRanked. Проверьте соединение.";
  }
  return null;
}
