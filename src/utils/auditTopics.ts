import { describeProject } from "./describeProject";

type CaseFacts = { title: string; description: string; tags: string[]; field: string; caption: string };
type Field = keyof CaseFacts;
type Question = { id: string; field: Field; text: string };

// Compare concrete deliverables. Branding, illustration, typography, tools,
// media and styles can belong to any of these projects.
const subjects = {
  "mobile app design": "digital",
  "web app design": "digital",
  "dashboard design": "digital",
  "saas dashboard": "digital",
  "ui ux design": "digital",
  "design system": "digital",
  "web design": "digital",
  "landing page design": "digital",
  "ecommerce website": "digital",
  "packaging design": "packaging",
  "label design": "packaging",
  "bottle design": "packaging",
  "book cover design": "publishing",
  "book design": "publishing",
  "album cover design": "publishing",
  "poster design": "publishing",
  "interior design": "interiors",
} as const;
type Subject = typeof subjects[keyof typeof subjects];
type Mention = { subject: Subject; quote: string };

const where: Record<Field, [string, string]> = {
  title: ["в названии", "in the title"],
  description: ["в описании", "in the description"],
  tags: ["в тегах", "in the tags"],
  field: ["в направлении", "in the creative field"],
  caption: ["в вашей подписи к обложке", "in your cover caption"],
};

function question(a: Field, first: Mention, b: Field, second: Mention, en: boolean): Question {
  return {
    id: b,
    field: b,
    text: en
      ? `How does “${second.quote}” ${where[b][1]} relate to “${first.quote}” ${where[a][1]}?`
      : `Как связаны «${first.quote}» ${where[a][0]} и «${second.quote}» ${where[b][0]}?`,
  };
}

// The tag picker handles word boundaries, URLs and negation. An audit needs
// narrower evidence: e.g. "приложение" can mean an appendix and "label" a UI label.
function evidenceFor(source: string, tag: string, evidence: string) {
  const start = source.indexOf(evidence);
  const before = source.slice(0, start);
  const after = source.slice(start + evidence.length);
  if (tag === "web design" && /^(?:сайт[а-я]*|web ?sites?)$/i.test(evidence) &&
      /(?:^|\s)(?:на|с|для|on|for|visit|from) +(?:(?:the|my|our|their|нашем|наш|вашем) +)?$/i.test(before)) return;
  if (tag === "ui ux design" && /^(?:apps?|applications?|приложени[а-я]*)$/i.test(evidence)) {
    if (/^ +(?:form|к договору|к документу|к отч[её]ту)(?!\p{L})/iu.test(after)) return;
    const prefix = before.match(/(?:^|[^\p{L}\p{N}])((?:mobile|web|banking|fintech|ios|android|fitness|банковск[а-я]*|дизайн|интерфейс[а-я]*|экран[а-я]*)[ -]+)$/iu);
    const suffix = after.match(/^[ -]+(?:design|interface|screenshots?|ui|ux|банка|для банка|для ios|для android)(?![\p{L}\p{N}])/iu);
    if (!prefix && !suffix) return;
    evidence = (prefix?.[1] ?? "") + evidence + (suffix?.[0] ?? "");
  }
  if (tag === "label design" && /^labels?$/i.test(evidence) &&
      (!/^ +design\b/i.test(after) || /\b(?:record|music|white|private|button|text) +$/i.test(before))) return;
  if (tag === "packaging design" && /^пачк/i.test(evidence) && !/^пачк(?:а|и|у|е|ой|ах|ам|ами)$/i.test(evidence)) return;
  // A qualifying phrase can separate the matched noun from a later exclusion.
  if (/^(?: +[\p{L}-]+){0,3} +(?:не +(?:вход|нуж|разработ|дела|созда|предусмотр)|нет(?:\s|$)|(?:not |isn['’]t |wasn['’]t )(?:included|part of|needed|requested)|out of scope)/iu.test(after)) return;
  if (/(?:отказались от|отказался от|исключили|ruled out|dropped) +$/i.test(before)) return;
  // Quote a short phrase verbatim, not an inferred English tag, URL or the
  // whole brief. Longer input uses only the words recognized by the picker.
  return source.length <= 48 && !/[<>@\p{C},;!?«»“”]|\.(?!$)|https?:|www\./iu.test(source)
    ? source.replace(/[.]$/, "") : evidence;
}

function mentions(raw: string): Mention[] {
  const source = raw.trim().slice(0, 10_000);
  if (!source) return [];
  const found = new Map<Subject, string>();
  // In a caption, "photo of the interface" is shorthand for "user interface".
  // Feed that phrase through the same exclusions, but quote only the original.
  const input = source.replace(/(\b(?:photo|image|screenshot|mockup) of (?:an? |the )?)(interface)\b/gi, "$1user $2");
  for (const { tag, evidence } of describeProject(input).tags) {
    if (!Object.hasOwn(subjects, tag)) continue;
    const subject = subjects[tag as keyof typeof subjects];
    if (found.has(subject)) continue;
    const original = source.includes(evidence) ? evidence : evidence.replace(/^user /i, "");
    const quote = evidenceFor(source, tag, original);
    if (quote) found.set(subject, quote);
  }
  return Array.from(found, ([subject, quote]) => ({ subject, quote }));
}

function overlap(left: Mention[], right: Mention[]) {
  return left.some(a => right.some(b => a.subject === b.subject));
}

export function auditTopics(data: CaseFacts, en: boolean): Question[] {
  const title = mentions(data.title);
  const description = mentions(data.description);
  const tags = data.tags.flatMap(mentions);
  const field = mentions(data.field);
  const caption = mentions(data.caption);
  const questions: Question[] = [];

  // A case can describe several deliverables. Use all the subjects established
  // by its author and never treat a matching secondary deliverable as an error.
  if (title.length && description.length && !overlap(title, description)) {
    const others = [...field, ...tags, ...caption];
    const reviewTitle = overlap(description, others) && !overlap(title, others);
    questions.push(reviewTitle
      ? question("description", description[0], "title", title[0], en)
      : question("title", title[0], "description", description[0], en));
  }
  const main = [...title, ...description];
  const anchor = main.length ? main : field;
  if (!anchor.length) return questions;
  const from = title.length ? "title" : description.length ? "description" : "field";
  // Check tags individually, since one leftover tag can hide among relevant ones.
  const unrelated = tags.find(tag => !overlap(anchor, [tag]));
  if (unrelated) questions.push(question(from, anchor[0], "tags", unrelated, en));
  if (main.length && field.length && !overlap(main, field)) {
    questions.push(question(from, anchor[0], "field", field[0], en));
  }
  if (caption.length && !overlap(anchor, caption)) {
    questions.push(question(from, anchor[0], "caption", caption[0], en));
  }
  return questions;
}
