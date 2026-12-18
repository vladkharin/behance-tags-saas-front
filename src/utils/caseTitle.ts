export type TitleLanguage = "ru" | "en";
export type TitleBrief = {
  brand: string;
  work: string;
  subject: string;
  detail: string;
  language: TitleLanguage;
};
export type TitleVariant = { angle: "purpose" | "brand" | "work" | "detail" | "subject" | "short"; text: string };
export type TitleSelection = { brief: TitleBrief; text: string; example: boolean; active?: number };

export const titleTypes = [
  ["Айдентика", "Brand Identity"], ["Дизайн упаковки", "Packaging Design"],
  ["Логотип", "Logo Design"], ["Мобильное приложение", "Mobile App Design"],
  ["Дизайн сайта", "Website Design"], ["Интернет-магазин", "E-commerce Website"],
  ["Дашборд", "Dashboard Design"], ["Веб-приложение", "Web App Design"],
  ["Дизайн-система", "Design System"], ["Иллюстрация", "Illustration"],
  ["3D-визуализация", "3D Visualization"], ["Моушн-дизайн", "Motion Design"],
  ["Дизайн интерьера", "Interior Design"], ["Предметная съёмка", "Product Photography"],
  ["Плакат", "Poster Design"], ["Лукбук", "Lookbook"], ["Дизайн книги", "Book Design"],
] as const;

// Genitive forms belong only to subjects in this list. Never inflect an
// unfamiliar name, guess a translation or invent a result for a client.
const subjects = [
  ["Кофе", "Coffee", "кофе"], ["Кофейня", "Coffee Shop", "кофейни"],
  ["Банк", "Banking", "банка"], ["Финтех", "Fintech", "финтеха"],
  ["Одежда", "Fashion", "одежды"], ["Бренд одежды", "Fashion Brand", "бренда одежды"],
  ["Уличная одежда", "Streetwear", "уличной одежды"],
  ["Косметика", "Cosmetics", "косметики"], ["Чай", "Tea", "чая"],
  ["Ресторан", "Restaurant", "ресторана"], ["Фестиваль", "Festival", "фестиваля"],
  ["Книжный магазин", "Bookstore", "книжного магазина"], ["Музей", "Museum", "музея"],
  ["Недвижимость", "Real Estate", "недвижимости"], ["Музыка", "Music", "музыки"],
  ["Путешествия", "Travel", "путешествий"], ["Фитнес", "Fitness", "фитнеса"],
  ["Аналитика", "Analytics", "аналитики"], ["Образование", "Education", "образования"],
  ["Студия дизайна", "Design Studio", "студии дизайна"],
] as const;
const details = [
  ["Поиск врача", "Doctor Search"], ["Запись на приём", "Appointment Booking"],
  ["Обмен сменами", "Shift Swapping"], ["График дежурств", "Shift Scheduling"],
  ["Отслеживание позиций", "Rank Tracking"], ["Поиск по тегам", "Tag Search"],
  ["Доставка еды", "Food Delivery"], ["Сравнение цен", "Price Comparison"],
  ["Ботаническая иллюстрация", "Botanical Illustration"],
  ["Логотип и лукбук", "Logo and Lookbook"], ["Лукбук", "Lookbook"],
  ["Логотип и меню", "Logo and Menu"], ["Этикетки", "Labels"],
  ["Анализ расходов", "Spending Insights"], ["История переводов", "Transfer History"],
  ["Визуализация данных", "Data Visualization"], ["Подбор шрифта", "Typography"],
  ["Корзина и оплата", "Cart and Checkout"], ["Тёмная тема", "Dark Mode"],
  ["3D-иллюстрации", "3D Illustrations"], ["Адаптивная вёрстка", "Responsive Layout"],
  ["Ручная графика", "Hand-drawn Graphics"], ["Анимация логотипа", "Logo Animation"],
] as const;
export const titleFields = { work: titleTypes, subject: subjects, detail: details };
export const titleSamples: TitleBrief[] = [
  { brand: "Tierra", work: "Дизайн упаковки", subject: "Кофе", detail: "Ботаническая иллюстрация", language: "ru" },
  { brand: "Forma", work: "Айдентика", subject: "Бренд одежды", detail: "Логотип и лукбук", language: "ru" },
  { brand: "Linea", work: "Мобильное приложение", subject: "Банк", detail: "Анализ расходов", language: "ru" },
];

export function cleanTitle(raw: string): string {
  return raw.normalize("NFC").replace(/[\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/gu, "")
    .replace(/[\s\p{Cc}]+/gu, " ").trim();
}

function key(raw: string) {
  return cleanTitle(raw).toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-я0-9\p{L}\p{N}]+/gu, " ").trim();
}
function match<T extends readonly (readonly string[])[]>(catalog: T, raw: string): T[number] | undefined {
  const value = key(raw);
  if (!value) return;
  return catalog.find(item => item.some(part => key(part) === value));
}
export function localizeBrief(brief: TitleBrief, language: TitleLanguage): TitleBrief {
  const index = language === "ru" ? 0 : 1;
  return {
    brand: cleanTitle(brief.brand),
    language,
    work: match(titleTypes, brief.work)?.[index] ?? cleanTitle(brief.work),
    subject: match(subjects, brief.subject)?.[index] ?? cleanTitle(brief.subject),
    detail: match(details, brief.detail)?.[index] ?? cleanTitle(brief.detail),
  };
}
export function isTitleSample(brief: TitleBrief) {
  const b = localizeBrief(brief, "ru");
  return titleSamples.some(item => key(item.brand) === key(b.brand) && item.work === b.work
    && item.subject === b.subject && item.detail === b.detail);
}
function includesPhrase(text: string, term: string) {
  return !!key(term) && (" " + key(text) + " ").includes(" " + key(term) + " ");
}

export function checkBrief(raw: TitleBrief) {
  const b = localizeBrief(raw, raw.language);
  const fields = [b.work, b.brand, b.subject, b.detail];
  if (!key(b.work)) return "work";
  if (fields.some(value => value && !key(value))) return "punctuation";
  if (fields.some(value => /https?:\/\/|www\.|\S+@\S+\.\S+/i.test(value))) return "link";
  if (![b.brand, b.subject, b.detail].some(word => key(word) && !includesPhrase(b.work, word))) return "specific";
}

const lower = (s: string) => s.startsWith("3D") ? s : s[0].toLowerCase() + s.slice(1);
function focusPhrase(brief: TitleBrief) {
  const { work, subject, language } = brief;
  if (!subject || key(work) === key(subject)) return work;
  // A free-form field can be an inflected phrase, a product name, or an acronym.
  // Leave its casing intact. Only combine known pairs as grammatical phrases.
  const item = match(subjects, subject);
  if (item && match(titleTypes, work)) {
    if (language === "en") {
      if (work === "Brand Identity" && item[1] === "Fashion Brand") return "Fashion Brand Identity";
      if (item[1] === "Banking" && work === "Mobile App Design") return "Mobile Banking App Design";
      return item[1] + " " + work;
    }
    const direct = ["Айдентика", "Логотип", "Дизайн сайта", "Мобильное приложение", "Лукбук",
      "Дизайн упаковки", "Дизайн интерьера", "Интернет-магазин", "Плакат", "3D-визуализация", "Предметная съёмка"];
    if (["Одежда", "Уличная одежда"].includes(subject) && ["Айдентика", "Логотип"].includes(work)) {
      return work + " бренда " + item[2];
    }
    if (subject === "Аналитика" && work === "Дашборд") return "Дашборд";
    return work + (direct.includes(work) ? " " : " для ") + item[2];
  }
  return work + " · " + subject;
}

export function buildCaseTitles(raw: TitleBrief): TitleVariant[] {
  if (checkBrief(raw)) return [];
  const b = localizeBrief(raw, raw.language);
  // Drop only whole repeated phrases. "Art" must not suppress "Cart".
  const taken = new Set([key(b.work)]);
  for (const field of ["brand", "subject", "detail"] as const) {
    if (taken.has(key(b[field])) || includesPhrase(b.work, b[field])) b[field] = "";
    else taken.add(key(b[field]));
  }
  const compact = focusPhrase(b);
  const withBrand = (work: string) => b.brand + " — " + (b.language === "ru" && match(titleTypes, b.work) ? lower(work) : work);
  const out: TitleVariant[] = [];
  const add = (angle: TitleVariant["angle"], text: string) => {
    if (!out.some(row => key(row.text) === key(text))) out.push({ angle, text });
  };
  // Give a concrete workflow priority over the broad industry. Only transform
  // recognized noun phrases; never guess verbs for arbitrary names or acronyms.
  const digital = ["Мобильное приложение","Дашборд","Веб-приложение","Дизайн сайта","Интернет-магазин"];
  const work = match(titleTypes,b.work)?.[0];
  const workflow = /^(?:обмен|позиц(?:ия|ии)|отслеживание|управление|запись|график|подбор|поиск|покупка|доставка|сравнение|анализ|бронирование|оплата|заказ|учёт|учет|расчёт|расчет|проверка|планирование|история|проверить|найти|отследить|упростить|сократить)(?:\s|$)/iu;
  const specific = work && digital.includes(work) && b.detail && (b.language==="ru" ? workflow.test(b.detail)
    : /\b(?:booking|tracking|search|delivery|scheduling|swapping|management|checkout|payments?|analytics|planner|comparison|reporting|monitoring)\b/i.test(b.detail));
  if (specific) {
    const phrase=b.language==="ru" ? lower(b.detail) : b.detail;
    const lead = b.brand ? b.brand+" — "+phrase : b.detail+" · "+b.work;
    if(titleLength(lead)<=80) add("purpose",lead);
  }
  if (b.brand && !(specific && compact.includes(" · "))) add("brand", withBrand(compact));
  if (specific) {
    add("work",(compact.includes(" · ") || b.subject==="Аналитика" ? b.work : compact)+" — "+b.detail);
    if(b.subject && b.subject!=="Аналитика") add("subject",b.subject+" · "+b.detail);
  } else if (b.detail) {
    add("work", compact + " — " + b.detail);
    add("detail", b.detail + " · " + (b.brand ? b.brand + " / " + b.work : b.work));
  } else if (b.brand) {
    add("work", compact + " — " + b.brand);
  } else if (b.subject) {
    add("subject", b.subject + " — " + b.work);
  }
  if (b.brand && b.subject) add("short", withBrand(b.work));
  else if (b.subject) add("short", compact);
  return out;
}

export function titleLength(text: string): number {
  if (typeof Intl.Segmenter !== "function") return Array.from(cleanTitle(text)).length;
  return [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(cleanTitle(text))].length;
}
