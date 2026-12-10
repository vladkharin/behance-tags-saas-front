export const PROJECT_TAG_HELPER_MAX_CHARACTERS = 20_000;
export const PROJECT_TAG_HELPER_MAX_ITEMS = 500;
export const BEHANCE_PROJECT_TAG_LIMIT = 10;

export type ProjectTagDelimiter = "lines" | "commas" | "semicolons";
export type ProjectTagHelperError = "too-long" | "too-many-items" | "empty" | "invalid-delimiter";
export type ProjectTagChange =
  | { kind: "whitespace"; item: number; before: string; after: string }
  | { kind: "empty"; item: number; before: string }
  | { kind: "duplicate"; item: number; before: string; duplicateOf: string };

export type PreparedProjectTags = {
  ok: true;
  tags: string[];
  inputCount: number;
  emptyCount: number;
  duplicateCount: number;
  normalizedCount: number;
  changes: ProjectTagChange[];
  caseVariants: string[][];
};

export type ProjectTagHelperResult = PreparedProjectTags | { ok: false; error: ProjectTagHelperError };

/** Local formatting only: separators are explicit; neither words nor case are changed. */
export function prepareProjectTags(input: string, delimiter: ProjectTagDelimiter): ProjectTagHelperResult {
  if (input.length > PROJECT_TAG_HELPER_MAX_CHARACTERS) return { ok: false, error: "too-long" };
  const separators = {
    lines: /\r\n|[\r\n\u2028\u2029]/,
    commas: /\r\n|[,\r\n\u2028\u2029]/,
    semicolons: /\r\n|[;\r\n\u2028\u2029]/,
  };
  if (!Object.hasOwn(separators, delimiter)) return { ok: false, error: "invalid-delimiter" };
  const separator = separators[delimiter];
  const items = input.split(separator);
  if (items.length > PROJECT_TAG_HELPER_MAX_ITEMS) return { ok: false, error: "too-many-items" };

  const tags: string[] = [], changes: ProjectTagChange[] = [];
  const seen = new Set<string>(), caseGroups = new Map<string, string[]>();
  let emptyCount = 0, duplicateCount = 0, normalizedCount = 0;
  for (const [index, before] of items.entries()) {
    const tag = before.trim().replace(/\s+/g, " ");
    const item = index + 1;
    if (!tag) {
      emptyCount++;
      changes.push({ kind: "empty", item, before });
    } else if (seen.has(tag)) {
      duplicateCount++;
      changes.push({ kind: "duplicate", item, before, duplicateOf: tag });
    } else {
      tags.push(tag);
      seen.add(tag);
      if (before !== tag) {
        normalizedCount++;
        changes.push({ kind: "whitespace", item, before, after: tag });
      }
      const key = tag.toLowerCase();
      caseGroups.set(key, [...(caseGroups.get(key) ?? []), tag]);
    }
  }
  if (!tags.length) return { ok: false, error: "empty" };
  return {
    ok: true, tags, inputCount: items.length, emptyCount, duplicateCount, normalizedCount,
    changes, caseVariants: [...caseGroups.values()].filter(group => group.length > 1),
  };
}
