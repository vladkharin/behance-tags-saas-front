import { readLocalStorage } from "./browserStorage";

export type AppLanguage = "ru" | "en";

export function normalizeLanguage(language: string | null | undefined): AppLanguage | null {
  const base = language?.trim().toLowerCase().split(/[-_]/, 1)[0];
  return base === "ru" || base === "en" ? base : null;
}

export function initialLanguage(): AppLanguage {
  // The initial article and its metadata must match the prerender. A saved
  // language choice still works; navigator/query/cookies never replace it.
  return normalizeLanguage(readLocalStorage("i18nextLng"))
    ?? normalizeLanguage(typeof document === "undefined" ? null : document.documentElement.lang)
    ?? "ru";
}
