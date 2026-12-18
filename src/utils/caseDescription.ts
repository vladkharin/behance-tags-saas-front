export type Language = "ru" | "en";
export const paragraphs = ["task","role","process","result"] as const;
export type Paragraph = typeof paragraphs[number];
export type Facts = Record<Paragraph | "title",string>;
export type Description = {
  sample?: true;
  facts: Facts;
  language: Language;
  edited: Partial<Record<Paragraph,string>>;
  compact: boolean;
};
export type DescriptionTransfer = { draft: Description; text: string; example: boolean };
export const emptyFacts: Facts = { title:"", task:"", role:"", process:"", result:"" };
export const factLimits: Record<keyof Facts,number> = { title:400, task:700, role:400, process:1200, result:800 };
export const editLimit = 2000;
export const tagTextLimit = 1500;

export const samples: Record<Language, Facts[]> = {
  ru: [{
    title: "Tierra — дизайн упаковки кофе",
    task: "помочь покупателю отличать сорта кофе Tierra на полке, сохранив узнаваемость серии",
    role: "дизайнер упаковки",
    process: "Я сравнила пачки на расстоянии вытянутой руки. Названия терялись, поэтому я вынесла регион на цветную полосу и увеличила кегль.",
    result: "Для обжарщика я подготовила макеты пачек и шаблон этикетки, в котором можно менять регион и помол.",
  },{
    title: "Linea — мобильное приложение банка",
    task: "показать клиентам Linea, куда уходят деньги за месяц",
    role: "продуктовый дизайнер",
    process: "На первом экране я собрал график расходов и список категорий. По нажатию на категорию открывается история операций.",
    result: "В прототипе для iOS можно перейти от общей суммы к отдельной покупке и вернуться к выбранному месяцу.",
  }],
  en: [{
    title: "Tierra — Coffee Packaging Design",
    task: "Help shoppers tell Tierra coffees apart on the shelf while keeping the range recognizable",
    role: "packaging designer",
    process: "I compared the packs at arm’s length. The names were hard to read, so I moved the region onto a colored band and increased the type size.",
    result: "I delivered print files and a label template that lets the roaster change the region and grind.",
  },{
    title: "Linea — Mobile Banking App Design",
    task: "Show Linea customers where their money goes each month",
    role: "product designer",
    process: "I paired a spending chart with a list of categories. Tapping a category opens its transaction history.",
    result: "The iOS prototype lets users open an individual purchase and return to the selected month.",
  }],
};
export function cleanFact(text: string) {
  return text.replace(/[\p{Cc}\u200b\u202a-\u202e\u2066-\u2069\ufeff]/gu," ").replace(/\s+/g," ").trim();
}
export function normalizeFacts(f: Facts): Facts {
  return { title: cleanFact(f.title), task: cleanFact(f.task), role: cleanFact(f.role), process: cleanFact(f.process), result: cleanFact(f.result) };
}
export function sameFacts(a: Facts, b: Facts) {
  return (Object.keys(emptyFacts) as (keyof Facts)[]).every(k => cleanFact(a[k]) === cleanFact(b[k]));
}
export const schedule: Record<Language, Facts> = {
  ru: {
    title: "Мобильное школьное расписание",
    task: "Показать ученику, в какой кабинет идти, если урок перенесли",
    role: "Я переделал карточку урока в мобильном расписании",
    process: "Раньше новый номер был только в подробностях урока. Я вынес его в расписание рядом со старым.",
    result: "В карточке алгебры на 10:20 видны обе подписи — „Было 204“ и „Теперь 312“.",
  },
  en: {
    title: "Mobile school timetable",
    task: "Show students where to go after a room change",
    role: "I redesigned the lesson card in the mobile timetable",
    process: "The new room number was buried in the lesson details. I put it next to the old one in the timetable.",
    result: "The 10:20 algebra card shows both labels, “Was 204” and “Now 312”.",
  },
};
export const scheduleReason = {
  ru: "Раньше новый номер был только в подробностях урока. Я вынес его в расписание и оставил старый номер рядом с новым, потому что ученик мог запомнить его утром.",
  en: "The new room number was buried in the lesson details. In the timetable I kept the old number next to the new one because students might remember it from the morning.",
};
export function isExample(f: Facts) {
  return [...samples.ru, ...samples.en, schedule.ru, schedule.en].some(sample => sameFacts(f, sample));
}
const meaningful = (value:string) => /[\p{L}]/u.test(value);
export function descriptionIssue(raw: Facts) {
  const f = normalizeFacts(raw);
  if (!f.task) return { field:"task", reason:"task" } as const;
  const seen = new Set<string>();
  for (const field of Object.keys(emptyFacts) as (keyof Facts)[]) {
    const value = f[field];
    if (!value) continue;
    if (raw[field].length > factLimits[field]) return { field, reason:"length" } as const;
    if (/(https?:\/\/|www\.|\S+@\S+\.\S+)/i.test(value)) return { field, reason:"link" } as const;
    if (!meaningful(value) && !(field === "title" && /\p{N}/u.test(value))) return { field, reason:"invalid" } as const;
    const normalized = value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    if (field !== "title" && seen.has(normalized)) return { field, reason:"duplicate" } as const;
    seen.add(normalized);
  }
  if (!f.role && !f.process && !f.result) return { field:"role", reason:"detail" } as const;
}

function end(s:string) {
  return !s || /[.!?…][)”»’"]*$/u.test(s) ? s : s.replace(/[;,:]+$/,"") + ".";
}
// Use a natural lead-in for short answers and leave standalone sentences,
// proper nouns, tense, pronouns and measurements as the author supplied them.
function wording(field: Paragraph, raw: string, language:Language) {
  const s = cleanFact(raw);
  if (!s) return "";
  const en = language === "en";
  if (field === "task") {
    if (!en && /^(?:помочь|упростить|создать|улучшить|проработать|подготовить|оформить|выделить|объяснить|собрать|спроектировать|пересобрать|переработать|разработать|объединить|сделать|показать|дать|привлечь|сократить|обновить|выстроить|построить|отразить|рассказать|подчеркнуть|заменить|запустить|найти|снизить|учесть|перевести|разделить|адаптировать|увеличить|поднять|донести|передать|придумать|превратить|нарисовать|добавить|повысить|переосмыслить|проверить|представить)\s/i.test(s)) {
      return end("Нужно было " + s[0].toLowerCase() + s.slice(1));
    }
    if (en && /^(?:add|build|bring|create|design|develop|help|highlight|improve|make|organize|present|reduce|redesign|show|simplify|support|turn|update|give|let|enable|introduce|explain|provide|refresh|reach|unify|replace|allow|communicate|connect|increase|keep|separate|clarify)\s/i.test(s)) {
      return end("The goal was to " + s[0].toLowerCase() + s.slice(1));
    }
  }
  if (field === "role" && s.length <= 110 && !/[.!?]\s/u.test(s) &&
      !/^(?:i |we |my |our |as |the |я |мы |мне |мо[яийё] |в |на |за |как |отвечал|работал|занимал|разработал|помог|курировал|руководил|сделал|создал|вёл |вела |led |designed |handled |responsible for )/i.test(s)) {
    if (!en && /^(?:[а-яё -]*(?:дизайнер|иллюстратор|фотограф|директор|редактор|разработчик|художник|аниматор|верстальщик)|[а-яё -]*(?:дизайн|съёмка|вёрстка|исследование|разработка|подготовка|иллюстрация|анимация)|[a-z/ -]+дизайнер)(?:[\s.,-]|$)/i.test(s))
      return end("Моя роль — " + s);
    if (en && /\b(?:designer|illustrator|director|artist|developer|photographer|animator|researcher|writer|lead|editor|architect|strategist)\b/i.test(s)) {
      const job = /^(?:a |an )/i.test(s) ? s : (/^[aeio]/i.test(s) || /^[FH-LMNRSX](?:[A-Z]|\b)/.test(s)) && !/^(?:one|euro|use)/i.test(s) ? "an " + s : "a " + s;
      return end("I worked as " + job);
    }
  }
  if (field === "result") {
    if (!en && /^(?:макет(?:ы)?|прототип(?:ы)?|комплект|набор|готовый|готовые|серия|шаблон|дизайн-система|проект|редизайн)\s/i.test(s) &&
        !/(?:был|содерж|позвол|можн|доступ|включ|получ|готов к|прош|отправ|провер|использ|стал|показ|уже|не |да[её]т)/iu.test(s) && s.split(" ").length < 9)
      return end("Результат работы — " + s[0].toLowerCase() + s.slice(1));
  }
  if (/^[а-яёa-z]/u.test(s) && !/^(?:iOS|iPhone|iPad|eBay|macOS|iMac|watchOS|eCommerce)/.test(s)) return end(s[0].toUpperCase()+s.slice(1));
  return end(s);
}
export function baseParagraph(d: Description, field: Paragraph) {
  return wording(field, d.facts[field], d.language);
}
export function composeDescription(facts: Facts, language: Language, previous?: Description): Description {
  const normalized = normalizeFacts(facts);
  const issue = descriptionIssue(facts);
  if (issue) throw new Error(issue.reason);
  // Editing or restoring a walkthrough must never promote it to a customer result.
  const sample = previous?.sample || isExample(normalized) || (previous && isExample(previous.facts));
  return { ...(sample ? { sample: true as const } : {}), facts:normalized, language, edited:{...previous?.edited}, compact:previous?.compact ?? false };
}
export function visibleParagraphs(d: Description) {
  const present = paragraphs.filter(k => d.facts[k] || d.edited[k] !== undefined);
  if (!d.compact) return present;
  return present.filter(k => k === "task" || k === (d.facts.result || d.edited.result ? "result" :
    d.facts.process || d.edited.process ? "process" : "role"));
}
export function outputText(d: Description) {
  const lines = visibleParagraphs(d).map(k => cleanFact(d.edited[k] ?? baseParagraph(d,k))).filter(Boolean);
  return lines.join(d.compact ? " " : "\n\n");
}
export function descriptionLength(text:string) {
  return typeof Intl.Segmenter === "function"
    ? Array.from(new Intl.Segmenter(undefined,{granularity:"grapheme"}).segment(text)).length
    : Array.from(text).length;
}

export function reviewDescription(d: Description) {
  const advice: ("role"|"process"|"evidence"|"generic")[] = [];
  const text = outputText(d);
  const process = d.edited.process ?? d.facts.process;
  const result = d.edited.result ?? d.facts.result;
  if (!d.compact && d.facts.role && !d.edited.role && d.facts.role.split(/\s/).length<=3 && !d.facts.process)
    advice.push("role");
  if (!d.compact && process && !/(?:потому|так как|поэтому|чтобы|ради|из-за|пришлось|оказал|вместо|для |\b(?:to|so|because|instead|since|after)\b)/i.test(process))
    advice.push("process");
  if (result && /(?:\d(?:[.,]\d+)?\s*%|рост |вырос|снизи|увелич|сократил|ускор|повыс|улучши|grew|improved|reduced|raised|increased|boosted|faster)/i.test(result))
    advice.push("evidence");
  if (/(?:уникальн|современн|стильн|интуитивн|инновационн|\b(?:unique|seamless|innovative|modern|intuitive)\b)/i.test(text))
    advice.push("generic");
  return advice;
}

export function addedNumbers(d: Description) {
  const numbers = (s:string) => s.match(/\p{N}+(?:[.,]\p{N}+)*%?/gu) ?? [];
  const facts = new Set(numbers(Object.values(d.facts).join(" ")));
  return Array.from(new Set(numbers(outputText(d)).filter(n=>!facts.has(n))));
}
export function hasText(d: Description) {
  return meaningful(outputText(d));
}
export function textForTags(d: Description) {
  return [d.facts.title,outputText(d)].filter(Boolean).join("\n\n");
}
