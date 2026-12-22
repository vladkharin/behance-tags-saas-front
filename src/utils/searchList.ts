import { parseTagsInput } from "./tagParser";
const key = "br:comparison:v1";
export type Draft = {
  phrases: string[];
  expires: number;
  owner?: string;
  projects: number;
};
export function prepare(input: string) {
  const parts = input.split(/[\n\r\t,;|]+/).filter((s) => s.trim());
  const phrases = parseTagsInput(input);
  const bad =
    parts.find(
      (s) =>
        !parseTagsInput(s).length ||
        /(?:https?:\/\/|www\.)/i.test(s) ||
        Array.from(s).some((c) => c.charCodeAt(0) < 32),
    ) ??
    phrases.find(
      (s) =>
        [...s].length > 120 || /^[=+@]/.test(s) || parseTagsInput(s)[0] !== s,
    );
  return {
    phrases,
    bad,
    duplicates: parts.length - phrases.length,
    valid: !bad && phrases.length > 0 && phrases.length <= 500,
  };
}
export function readList(owner?: string): Draft | undefined {
  try {
    const d = JSON.parse(sessionStorage.getItem(key) || "null");
    if (!d) return;
    if (!Number.isFinite(d.expires) || d.expires <= Date.now()) {
      sessionStorage.removeItem(key);
      return;
    }
    if (d.owner && d.owner !== owner) return;
    if (
      !Array.isArray(d.phrases) ||
      d.phrases.length > 500 ||
      !d.phrases.every((p: unknown) => typeof p === "string") ||
      !Number.isInteger(d.projects) ||
      d.projects < 1 ||
      d.projects > 10
    )
      return;
    const checked = prepare(d.phrases.join("\n"));
    if (
      checked.valid &&
      JSON.stringify(checked.phrases) === JSON.stringify(d.phrases)
    )
      return d;
  } catch {
    return;
  }
}
export function storeList(d: Draft | undefined, owner?: string) {
  try {
    const old = JSON.parse(sessionStorage.getItem(key) || "null");
    if (old?.owner && old.owner !== owner && old.expires > Date.now())
      return false;
    if (d) {
      if (d.expires <= Date.now() || d.owner !== owner) return false;
      sessionStorage.setItem(key, JSON.stringify(d));
      return !!readList(owner);
    }
    sessionStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
export function downloadText(text: string, filename: string) {
  try {
    const a = document.createElement("a");
    a.download = filename;
    a.href = URL.createObjectURL(
      new Blob([text], { type: "text/plain;charset=utf-8" }),
    );
    try {
      a.click();
    } finally {
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    }
    return true;
  } catch {
    return false;
  }
}
