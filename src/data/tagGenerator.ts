import { NICHE_TAGS_DATA } from "./nicheTagsData";

// The first three details are checked in the example. Each detail toggles a single phrase.
type Detail = [phrase: string, ru: string, en: string];
type ProjectType = { ru: string; en: string; base: string[]; details: Detail[] };
export type Direction = { slug: string; ru: string; en: string; projects: ProjectType[] };

const figma: Detail = ["figma design", "Figma", "Figma"];
const flow: Detail = ["user flow", "Сценарии", "User flows"];
const dark: Detail = ["dark mode ui", "Тёмная тема", "Dark mode"];
const components: Detail = ["ui components", "Компоненты", "Components"];
const charts: Detail = ["data visualization", "Графики", "Charts"];
const identity: Detail = ["visual identity", "Айдентика", "Identity"];
const type: Detail = ["typography design", "Типографика", "Typography"];
const mark: Detail = ["logo design", "Логотип", "Logo"];
const label: Detail = ["label design", "Этикетка", "Label"];
const box: Detail = ["box design", "Коробка", "Box"];
const adaptive: Detail = ["responsive website", "Адаптив", "Responsive"];
const minimal: Detail = ["minimalist web", "Минимализм", "Minimalism"];
const motion: Detail = ["motion graphics", "Моушн-графика", "Motion graphics"];
const blender: Detail = ["blender 3d", "Blender", "Blender"];
const cinema: Detail = ["cinema 4d", "Cinema 4D", "Cinema 4D"];
const octane: Detail = ["octane render", "Octane", "Octane"];
const print: Detail = ["print design", "Печать", "Print"];

export const directions: Direction[] = [
  { slug: "ui-ux-design", ru: "UI/UX", en: "UI/UX", projects: [
    { ru: "Мобильное приложение", en: "Mobile app", base: ["mobile app design", "ui ux design"],
      details: [["ios design", "iOS", "iOS"], flow, dark, ["android app design", "Android", "Android"], ["fintech app", "Финансы", "Finance"], ["ecommerce app", "Магазин", "Shopping"], components, figma] },
    { ru: "Веб-приложение", en: "Web app", base: ["web app design", "ui ux design"],
      details: [["saas dashboard", "SaaS-панель", "SaaS dashboard"], charts, components, flow, dark, figma] },
    { ru: "Дизайн-система", en: "Design system", base: ["design system", "ui components"],
      details: [["design tokens", "Токены", "Tokens"], dark, figma, ["icon design", "Иконки", "Icons"], type, ["web app design", "Веб-приложение", "Web app"]] },
  ] },
  { slug: "branding-identity", ru: "Брендинг", en: "Branding", projects: [
    { ru: "Фирменный стиль", en: "Brand identity", base: ["visual identity", "branding"],
      details: [mark, type, ["brand guidelines", "Брендбук", "Brand book"], ["stationery design", "Бланки и визитки", "Stationery"], ["packaging design", "Упаковка", "Packaging"], ["brand strategy", "Стратегия", "Strategy"]] },
    { ru: "Логотип", en: "Logo", base: ["logo design"],
      details: [["wordmark logo", "Словесный знак", "Wordmark"], ["lettering", "Леттеринг", "Lettering"], ["logo guidelines", "Правила использования", "Guidelines"], ["minimal logo", "Минимализм", "Minimalism"], identity] },
    { ru: "Айдентика кафе", en: "Café identity", base: ["cafe branding", "visual identity"],
      details: [mark, ["menu design", "Меню", "Menu"], ["signage design", "Вывеска", "Signage"], type, ["coffee packaging", "Пачка кофе", "Coffee bag"], ["brand guidelines", "Брендбук", "Brand book"]] },
  ] },
  { slug: "web-design-landing", ru: "Веб", en: "Web", projects: [
    { ru: "Лендинг", en: "Landing page", base: ["landing page design", "web design"],
      details: [adaptive, minimal, figma, ["saas website", "SaaS", "SaaS"], ["web animation", "Анимация", "Animation"], type] },
    { ru: "Интернет-магазин", en: "Online store", base: ["ecommerce website", "web design"],
      details: [adaptive, ["product page", "Карточка товара", "Product page"], ["checkout design", "Оформление заказа", "Checkout"], flow, figma, ["fashion website", "Одежда", "Fashion"]] },
    { ru: "Сайт-портфолио", en: "Portfolio website", base: ["portfolio website", "web design"],
      details: [adaptive, type, minimal, ["web animation", "Анимация", "Animation"], ["photography portfolio", "Фотография", "Photography"], figma] },
  ] },
  { slug: "3d-motion-graphics", ru: "3D и моушн", en: "3D & motion", projects: [
    { ru: "Предметная визуализация", en: "Product rendering", base: ["product render 3d", "product visualization"],
      details: [blender, ["studio lighting", "Студийный свет", "Studio lighting"], ["product packaging", "Упаковка", "Packaging"], cinema, octane, ["3d animation", "Анимация", "Animation"]] },
    { ru: "Анимация", en: "Animation", base: ["3d animation"],
      details: [motion, cinema, ["loop animation", "Зацикленный ролик", "Loop"], blender, octane, ["character animation", "Персонаж", "Character"]] },
    { ru: "Абстрактная композиция", en: "Abstract composition", base: ["abstract 3d", "3d art design"],
      details: [["geometric shapes", "Геометрия", "Geometry"], ["glass material", "Стекло", "Glass"], blender, cinema, motion, octane] },
  ] },
  { slug: "packaging-label", ru: "Упаковка", en: "Packaging", projects: [
    { ru: "Упаковка продукта", en: "Product packaging", base: ["packaging design"],
      details: [label, box, type, identity, print, ["sustainable packaging", "Экодизайн", "Sustainable design"]] },
    { ru: "Упаковка кофе", en: "Coffee packaging", base: ["coffee packaging", "packaging design"],
      details: [label, type, print, box, identity, ["illustration", "Иллюстрация", "Illustration"]] },
    { ru: "Косметическая линейка", en: "Cosmetics line", base: ["cosmetics packaging", "packaging design"],
      details: [box, label, identity, type, print, ["bottle design", "Флакон", "Bottle"]] },
  ] },
];

const descriptions = new Map(NICHE_TAGS_DATA.flatMap(niche => niche.tags.map(item => [item.tag, item] as const)));

export function explainTag(tag: string, en: boolean): string {
  const match = descriptions.get(tag.toLowerCase());
  if (match) return en ? match.descriptionEn : match.descriptionRu;
  return en ? "Which image or step in your case demonstrates this phrase?" : "На каком изображении или этапе работы видна эта деталь?";
}
