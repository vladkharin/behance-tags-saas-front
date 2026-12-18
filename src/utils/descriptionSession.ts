import {
  descriptionIssue, editLimit, emptyFacts, factLimits, paragraphs, type Facts, type Description,
} from "./caseDescription";

const storageKey = (owner: string) => "beranked:case-description:v2:" + owner;

function parse(raw: string): Description | null {
  if (raw.length > 78000) return null;
  const { facts, compact, language, edited, sample } = JSON.parse(raw);
  if (!facts || !edited || !["ru","en"].includes(language) || typeof compact !== "boolean") return null;
  const clean = { ...emptyFacts };
  for (const field of Object.keys(clean) as (keyof Facts)[]) {
    if (typeof facts[field] !== "string" || facts[field].length > factLimits[field]) return null;
    clean[field] = facts[field];
  }
  if (descriptionIssue(clean)) return null;
  const draft: Description = { facts:clean, language, compact, edited:{} };
  if (sample === true) draft.sample = true;
  for (const field of paragraphs) {
    if (edited[field] === undefined) continue;
    if (typeof edited[field] !== "string" || edited[field].length > editLimit) return null;
    draft.edited[field] = edited[field];
  }
  return draft;
}
export function readDescription(owner = "guest") {
  const key = storageKey(owner);
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? parse(raw) : null;
  } catch { return null; }
}
export function saveDescription(draft: Description | null, owner = "guest") {
  const key = storageKey(owner);
  try {
    if (draft) {
      const raw = JSON.stringify(draft);
      if (!parse(raw)) return false;
      sessionStorage.setItem(key,raw);
      return sessionStorage.getItem(key) === raw;
    }
    sessionStorage.removeItem(key);
    return sessionStorage.getItem(key) === null;
  } catch { return false; }
}

export function downloadDescription(text: string, name="beranked-description.txt") {
  const link = document.createElement("a");
  let url: string | undefined;
  try {
    url = URL.createObjectURL(new Blob([text+"\n"], { type:"text/plain;charset=utf-8" }));
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    if (url) {
      const created = url;
      setTimeout(() => URL.revokeObjectURL(created), 30000);
    }
  }
}
