import { checkBrief, cleanTitle, isTitleSample, type TitleSelection } from "./caseTitle";

const storageKey = (owner: string) => "beranked:title-draft:v2:" + owner;

// Only an explicit save writes content. No account token or analytics ID in the draft.
export function readTitleDraft(owner = "guest"): TitleSelection | null {
  const draftKey = storageKey(owner);
  try {
    const { brief, text, active } = JSON.parse(sessionStorage.getItem(draftKey) ?? "null") ?? {};
    if (!brief || !["ru", "en"].includes(brief.language) ||
        [brief.brand, brief.work, brief.subject, brief.detail].some(x => typeof x !== "string" || x.length > 100)
        || typeof text !== "string" || text.length > 500 || !cleanTitle(text) || checkBrief(brief)) return null;
    const { brand, work, subject, detail, language } = brief;
    return { brief: {brand, work, subject, detail, language}, text, active: Number.isInteger(active) && active >= 0 ? active : undefined, example: isTitleSample(brief) };
  } catch { return null; }
}

export function storeTitleDraft(item: TitleSelection | null, owner = "guest"): boolean {
  const draftKey = storageKey(owner);
  try {
    if (!item) {
      sessionStorage.removeItem(draftKey);
      return sessionStorage.getItem(draftKey) === null;
    }
    const value = JSON.stringify({ brief: item.brief, text: item.text, active: item.active });
    sessionStorage.setItem(draftKey, value);
    return sessionStorage.getItem(draftKey) === value;
  } catch { return false; }
}
