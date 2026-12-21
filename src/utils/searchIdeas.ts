import { describeProject } from "./describeProject";
import { parseTagsInput } from "./tagParser";

export type IdeaKind = "base" | "combined" | "candidate";
export type SearchIdea = { phrase: string; kind: IdeaKind; source: string };

export function searchIdeas(
  title: string,
  services: string,
  niches: string,
  tracked: string[],
) {
  const bases = parseTagsInput(services);
  const qualifiers = parseTagsInput(niches);
  const seen = new Set(
    tracked.map((t) =>
      t
        .toLowerCase()
        .trim()
        .replace(/^#+\s*/, "")
        .replace(/\s+/g, " "),
    ),
  );
  const ideas: SearchIdea[] = [];
  const invalid = [...bases, ...qualifiers].some(
    (s) =>
      !/^[\p{L}\p{N}]/u.test(s) ||
      !/\p{L}/u.test(s) ||
      /[\p{Cc}\p{Cf}]|https?:\/\//u.test(s) ||
      [...s].length > 120,
  );
  const problem =
    bases.length > 10 || qualifiers.length > 20
      ? "count"
      : invalid
        ? "format"
        : null;
  let skipped = 0;
  function add(phrase: string, kind: IdeaKind, source: string) {
    if (seen.has(phrase)) return;
    if ([...phrase].length > 120) {
      skipped++;
      return;
    }
    seen.add(phrase);
    ideas.push({ phrase, kind, source });
  }
  // An existing monitored phrase can still be a useful root for a new combination.
  if (!problem) {
    for (const base of bases) add(base, "base", base);
    for (const base of bases)
      for (const niche of qualifiers) {
        // Avoid repeated words and mixing scripts automatically. The author can
        // still enter a specific bilingual phrase manually in the regular editor.
        const ru = /[а-яё]/i.test(base);
        const common = base
          .split(/\s+/)
          .some((word) => niche.split(/\s+/).includes(word));
        if (common || ru !== /[а-яё]/i.test(niche)) {
          skipped++;
          continue;
        }
        add(
          ru ? base + " " + niche : niche + " " + base,
          "combined",
          base + " + " + niche,
        );
      }
    for (const { tag, evidence } of describeProject(title).tags.slice(0, 10)) {
      add(tag, "candidate", evidence);
    }
  }
  return { ideas, problem, skipped, bases, qualifiers };
}
