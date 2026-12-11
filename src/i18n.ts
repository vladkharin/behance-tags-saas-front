// src/i18n.ts
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { initialLanguage, normalizeLanguage } from "./utils/language";
import { writeLocalStorage } from "./utils/browserStorage";

import en from "./locales/en.json";
import ru from "./locales/ru.json";

i18n.on("languageChanged", (language) => {
  const normalized = normalizeLanguage(language);
  if (normalized) writeLocalStorage("i18nextLng", normalized);
});

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      ru: { translation: ru },
    },
    lng: initialLanguage(),
    supportedLngs: ["ru", "en"],
    load: "languageOnly",
    fallbackLng: "ru",
    returnObjects: true,
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
