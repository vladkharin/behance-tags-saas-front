import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { normalizeLanguage } from "../utils/language";

export function WaitingLabel({ delayed = false }: { delayed?: boolean }) {
  const { t, i18n } = useTranslation();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(timer);
  }, []);

  const message = normalizeLanguage(i18n.language) === "en"
    ? "Still waiting for the server. Please keep this page open."
    : "Ждём ответа сервера. Оставьте страницу открытой.";
  if (delayed) return slow ? <span className="max-w-sm text-center text-sm font-medium">{message}</span> : null;
  return <span role="status">{slow ? message : t("auth.loading")}</span>;
}
