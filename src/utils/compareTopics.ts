import { topics, subjectPair } from "./caseSubjects";
import { titleTypes } from "./caseTitle";
import { describeProject } from "./describeProject";
import { BEHANCE_PROJECT_TAG_LIMIT } from "./projectTagHelper";

export type Study = { title: string; field: string; tags: string[] };
type Row = { tag: string; count: number; indices: number[]; mine: boolean };
type Match = { index: number; overlap: string[]; fields: string[]; related: boolean; reason: string };
type Comparison = { rows: Row[]; matches: Match[]; suggestion: { text: string; tag?: string }; included: number[] };

function normalize(text: string) {
  return text.normalize("NFKC").toLowerCase().replace(/\s+/gu, " ").trim();
}

// Only creative fields get aliases. Tag frequencies always refer to exact
// normalized phrases, so e.g. UI/UX, UI UX and UX/UI remain three rows.
const fieldKey = (text: string) => normalize(text).replace(/\s*\/\s*/g, "/").replace(/[‐‑–—]/g, "-");
const aliases = new Map<string, string>();
for (const pair of [
  ...titleTypes,
  ["packaging", "package design", "упаковка", "packaging design", "дизайн упаковки"],
  ["branding", "брендинг", "айдентика", "brand identity", "visual identity", "фирменный стиль"],
  ["ui/ux", "ux/ui", "ui ux", "ux ui", "ui/ux design", "ux/ui design", "дизайн интерфейсов", "дизайн интерфейса"],
  ["web design", "website design", "дизайн сайта", "веб-дизайн", "веб дизайн"],
  ["graphic design", "графический дизайн"],
  ["interaction design", "дизайн взаимодействия"],
  ["user experience", "пользовательский опыт", "ux design", "ux"],
  ["user interface", "пользовательский интерфейс", "ui design", "ui"],
  ["motion graphics", "motion design", "моушн-дизайн", "моушн графика", "моушн-графика"],
  ["art direction", "арт-дирекшн", "арт-дирекция"],
  ["photography", "фотография", "фотосъёмка", "фотосъемка"],
  ["product design", "предметный дизайн", "продуктовый дизайн"],
  ["industrial design", "промышленный дизайн"],
  ["architecture", "архитектура"],
  ["fashion", "мода"],
  ["digital art", "цифровое искусство"],
  ["animation", "анимация"],
  ["typography", "типографика"],
  ["editorial design", "редакционный дизайн"],
  ["advertising", "реклама"],
]) {
  for (const name of pair) aliases.set(fieldKey(name), fieldKey(pair[0]));
}

function creativeFields(raw: string) {
  const values = new Map<string, string>();
  for (const item of normalize(raw).split(",")) {
    const field = item.trim();
    const name = fieldKey(field);
    const key = aliases.get(name) ?? name;
    if (key && !values.has(key)) values.set(key, field);
  }
  return values;
}

// Shared tools and broad labels can appear in the table, but cannot select
// a project or justify applying a new tag on their own.
const broad = new Set([
  "design", "дизайн", "illustration", "иллюстрация", "иллюстрации", "art", "арт", "digital", "creative",
  "minimal", "minimalist", "minimalism", "минимализм", "portfolio", "портфолио", "case study", "проект",
  "figma", "figma design", "фигма", "скетч", "sketch", "sketch app", "adobe", "illustrator", "adobe illustrator",
  "photoshop", "adobe photoshop", "фотошоп", "blender", "blender 3d", "after effects", "adobe after effects",
  "cinema 4d", "c4d", "midjourney", "ai", "3ds max", "webflow", "tilda", "procreate", "indesign", "adobe indesign",
]);
const genericTags = new Set([
  "graphic design", "графический дизайн", "branding", "брендинг", "typography", "типографика",
  "photography", "фотография", "3d", "2d", "ui", "ux", "ui/ux", "ux/ui", "ui ux", "ux ui",
  "brand", "бренд", "digital art", "art direction",
]);
const specific = (tag: string) => /\p{L}/u.test(tag) && !broad.has(tag) && !genericTags.has(tag);

// Use deliverables, not every inferred tag: both dashboards and mobile apps
// can suggest "ui ux design", which does not make them the same type.
const deliverables = new Set([
  "packaging design", "label design", "bottle design", "mobile app design", "web app design",
  "dashboard design", "saas dashboard", "design system", "landing page design", "ecommerce website",
  "web design", "logo design", "visual identity", "branding", "brand guidelines", "lookbook",
  "book design", "book cover design", "album cover design", "poster design", "editorial illustration",
  "character design", "product photography", "fashion photography", "interior design", "motion graphics",
  "product visualization", "3d animation", "2d animation", "game design", "presentation design",
]);

function titleEvidence(title: string, tags: ReturnType<typeof describeProject>["tags"]) {
  const evidence = new Map<string, string>();
  for (const { tag, evidence: phrase } of tags) {
    if (!deliverables.has(tag)) continue;
    if (tag === "label design" && /^labels?$/i.test(phrase) && !/\blabel design\b/i.test(title)) continue;
    evidence.set(tag === "saas dashboard" ? "dashboard design" : tag, phrase);
  }
  return evidence;
}

function prepare(input: Study) {
  const { tags } = describeProject(input.title);
  return {
    tags: new Set(input.tags.map(normalize).filter(Boolean)),
    subjects: topics([input.title,...input.tags].join(". ")),
    fields: creativeFields(input.field),
    evidence: titleEvidence(input.title, tags),
    direct: new Set(tags.map(t => t.tag)),
  };
}
type Prepared = ReturnType<typeof prepare>;

function match(own: Prepared, other: Prepared, index: number, en: boolean): Match {
  const overlap = [...own.tags].filter(tag => other.tags.has(tag));
  const fields = [...own.fields].filter(([key]) => other.fields.has(key)).map(([, name]) => name);
  const field = fields.find(f => !broad.has(f));
  const tag = overlap.find(specific);
  const type = [...own.evidence.keys()].find(key => other.evidence.has(key));
  const common = { index, fields, overlap };
  const pair=subjectPair(own.subjects,other.subjects);
  if (pair?.kind==="different" && type && ["packaging design","label design","bottle design"].includes(type))
    return {...common,related:true,reason:en
      ? `Similar format, different products (“${pair.left}” and “${pair.right}”). Compare presentation only.`
      : `Общий формат, разные продукты («${pair.left}» и «${pair.right}»). Сравнивайте только подачу.`};
  if (pair?.kind==="different") return { ...common, related:false, reason:en
    ? `Different subjects (“${pair.left}” and “${pair.right}”). Choose a reference with a similar use case.`
    : `Разные темы («${pair.left}» и «${pair.right}»). Выберите пример с похожей задачей.` };
  if (field) return { ...common, related: true, reason: en
    ? `Shared creative field “${field}”.` : `Общее направление «${field}».` };
  if (tag) return { ...common, related: true, reason: en
    ? `Both projects use the tag “${tag}”.` : `В обоих проектах есть тег «${tag}».` };
  if (type) {
    const a = own.evidence.get(type);
    const b = other.evidence.get(type);
    return { ...common, related: true, reason: en
      ? `The titles describe the same type of work with “${a}” and “${b}”.`
      : `Фразы «${a}» и «${b}» в названиях указывают на один вид работы.` };
  }
  const weak = fields[0] ?? overlap[0];
  if (weak) return { ...common, related: false, reason: en
    ? `“${weak}” is too general to establish a shared subject.`
    : `Совпадение по «${weak}» слишком общее для сравнения.` };
  return { ...common, related: false, reason: en
    ? "No shared creative field, specific tag or recognizable project type in the titles."
    : "Не нашлось общего направления, предметного тега или общего типа работы в названиях." };
}

function suggest(source: Study, own: Prepared, rows: Row[], total: number, en: boolean): Comparison["suggestion"] {
  const example = [...own.tags].find(specific) ?? [...own.fields.values()].find(f => !broad.has(f));
  if (!total) return { text: en
    ? `Choose a project ${example ? `about “${example}”` : "showing the same type of work"}. Enter its field and tags to compare it.`
    : `Подберите проект ${example ? `по теме «${example}»` : "того же типа"}. Укажите его направление и теги для сравнения.` };

  // Require independent repetition AND support from the designer's own facts.
  // Never propose a competitor's phrase simply because it was frequent.
  const repeated = rows.filter(r => r.count >= 2 && specific(r.tag));
  const candidates = repeated.filter(r => !r.mine);
  const title = " " + normalize(source.title) + " ";
  // The picker returns English tags even for a Russian title. A literal local
  // phrase can also qualify when it includes a recognized deliverable.
  const wording = [...own.evidence.values()].map(normalize);
  const exact = (tag: string) => tag.includes(" ") && title.includes(" " + tag + " ") &&
    wording.some(item => (" " + tag + " ").includes(" " + item + " "));
  const supported = new Set(describeProject([source.title, ...own.tags, ...own.fields.values()].join(". ")).tags.map(t => t.tag));
  const candidate = candidates.find(row => own.direct.has(row.tag) || exact(row.tag)) ??
    candidates.find(row => supported.has(row.tag));
  if (candidate) {
    const { tag, count } = candidate;
    const full = source.tags.length >= BEHANCE_PROJECT_TAG_LIMIT;
    const text = en
      ? `“${tag}” appears in ${count} of ${total} comparable projects. If it accurately describes what you show, ${full ? "replace a less precise tag with it" : "try it on your project"}.`
      : `Тег «${tag}» есть в ${count} из ${total} сопоставимых работ. Если он точно описывает то, что вы показываете, ${full ? "замените им менее точный тег" : "попробуйте его в своём проекте"}.`;
    return { text, tag };
  }
  const shared = repeated.find(r => r.mine);
  if (shared) return { text: en
    ? `You and ${shared.count} of ${total} comparable projects use “${shared.tag}”. Check whether the opening image makes that subject clear.`
    : `Тег «${shared.tag}» есть у вас и в ${shared.count} из ${total} сопоставимых работ. Проверьте, понятна ли эта тема по первому изображению.` };
  return { text: en
    ? `Find one more project ${example ? `about “${example}”` : "with the same subject"}. Check which specific tags occur in at least two comparable projects.`
    : `Найдите ещё один проект ${example ? `по теме «${example}»` : "того же типа"}. Проверьте, какие предметные теги повторяются хотя бы в двух сопоставимых работах.` };
}

export function compareTopics(own: Study, others: Study[], en: boolean): Comparison {
  const source = prepare(own);
  const matches: Match[] = [];
  const included: number[] = [];
  const usage = new Map<string, number[]>();
  others.forEach((study, index) => {
    const other = prepare(study);
    const result = match(source, other, index, en);
    matches.push(result);
    if (!result.related) return;
    included.push(index);
    for (const tag of other.tags) {
      const indices = usage.get(tag) ?? [];
      indices.push(index);
      usage.set(tag, indices);
    }
  });
  const rows = [...usage].map(([tag, indices]) => ({ tag, count: indices.length, indices, mine: source.tags.has(tag) }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, "en"));
  return { rows, matches, included, suggestion: suggest(own, source, rows, included.length, en) };
}
