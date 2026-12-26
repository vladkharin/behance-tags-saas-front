import { describe, expect, it } from "vitest";
import { directions } from "../data/tagGenerator";
import { buildCaseTitles, titleTypes } from "../utils/caseTitle";
import { describeProject } from "../utils/describeProject";

const words = (text: string) => describeProject(text).tags.map(item => item.tag);

describe("local description matching", () => {
  const cases: [string, string, number, string[]][] = [
    ["Мобильное приложение для банка на iOS. Тёмная тема, графики расходов и переводы. Дизайн в Figma.",
      "ui-ux-design", 0, ["mobile app design", "mobile banking", "fintech app", "ios design", "dark mode ui", "data visualization", "money transfer", "figma design"]],
    ["Web app, SaaS dashboard, UI components, charts", "ui-ux-design", 1,
      ["web app design", "saas dashboard", "ui components", "data visualization"]],
    ["Дизайн-система, иконки и дизайн-токены в Figma", "ui-ux-design", 2, ["design system", "icon design", "design tokens"]],
    ["Обновили фирменный стиль и брендбук, отрисовали логотип", "branding-identity", 0,
      ["visual identity", "brand guidelines", "logo design"]],
    ["Minimalist wordmark logo and lettering", "branding-identity", 1, ["logo design", "wordmark logo", "lettering"]],
    ["Айдентика кофейни. Логотип, меню, вывеска и упаковка кофе.", "branding-identity", 2,
      ["cafe branding", "visual identity", "logo design", "menu design", "signage design", "coffee packaging"]],
    ["Лендинг онлайн-школы, адаптив, типографика, Figma", "web-design-landing", 0,
      ["landing page design", "responsive website", "typography design"]],
    ["Интернет-магазин одежды с адаптивной вёрсткой, карточками товаров и оформлением заказа",
      "web-design-landing", 1, ["ecommerce website", "fashion website", "responsive website", "product page", "checkout design"]],
    ["Photography portfolio website, minimal responsive design", "web-design-landing", 2,
      ["portfolio website", "photography portfolio", "responsive website", "minimalist web"]],
    ["Предметная визуализация в Blender, 3D", "3d-motion-graphics", 0, ["product render 3d", "blender 3d"]],
    ["Looping 3D character animation in Cinema 4D", "3d-motion-graphics", 1,
      ["3d animation", "loop animation", "character animation", "cinema 4d"]],
    ["Абстрактная 3д композиция со стеклом", "3d-motion-graphics", 2, ["abstract 3d", "glass material"]],
    ["Придумал коробку, упаковку и этикетку", "packaging-label", 0, ["packaging design", "box design", "label design"]],
    ["Sustainable coffee packaging and label", "packaging-label", 1, ["coffee packaging", "sustainable packaging", "label design"]],
    ["Упаковка косметики, дизайн флакона и коробки", "packaging-label", 2, ["cosmetics packaging", "bottle design", "box design"]],
  ];
  it.each(cases)("%s", (source, slug, type, expected) => {
    const result = describeProject(source);
    expect(result.niche).toBe(slug);
    expect(result.type).toBe(type);
    const project = directions.find(d => d.slug === result.niche)?.projects[result.type!];
    expect(project).toBeDefined();
    expect(words(source).slice(0, 10)).toEqual(expect.arrayContaining(expected));
    for (const { evidence } of result.tags) {
      expect(source.includes(evidence)).toBe(true);
      expect(evidence.length).toBeGreaterThan(0);
      expect(evidence.length).toBeLessThan(45);
    }
  });

  it("keeps English and Russian descriptions of the same examples in sync", () => {
    expect(words("A mobile banking app for iOS. Dark mode, spending charts and money transfers. Designed in Figma."))
      .toEqual(words(cases[0][0]));
    expect(words("Brand identity for a coffee shop. A logo, menu, signage and coffee packaging."))
      .toEqual(words(cases[5][0]));
    expect(words("Responsive fashion e-commerce website with product pages and checkout."))
      .toEqual(words(cases[7][0]));
  });
  it("distinguishes publication formats and does not invent a template for an illustration", () => {
    expect(words("Обложка книги. Иллюстрация акварелью и леттеринг."))
      .toEqual(["book cover design", "illustration", "watercolor", "lettering"]);
    expect(words("Album cover and poster design")).toEqual(["album cover design", "poster design"]);
  });

  it.each(titleTypes)("finds tags for every built-in title type in both languages: %s / %s", (ru, en) => {
    const variants = (work: string, language: "ru" | "en") =>
      buildCaseTitles({ work, language, brand: "Sol", subject: "", detail: "" }).map(v => words(v.text));
    const russian = variants(ru, "ru");
    expect(russian.length).toBeGreaterThan(0);
    for (const tags of russian) expect(tags.length).toBeGreaterThan(0);
    expect(variants(en, "en")).toEqual(russian);
  });

  it("recognises book design without assuming a cover, lookbook or brand book", () => {
    for (const evidence of ["дизайн книги", "Book Design"]) {
      expect(describeProject("Sol — " + evidence)).toEqual({ tags: [{ tag: "book design", evidence }] });
    }
    expect(words("Book cover design")).toEqual(["book cover design"]);
    expect(words("Brand book design")).toContain("brand guidelines");
    expect(words("Look book design")).toContain("lookbook");
    for (const text of [
      "Brand book design", "Look book design", "Lookbook design", "Дизайн книжного магазина",
      "Книги по дизайну", "No book design", "Дизайн книги не входил в проект", "Book design not included",
    ]) expect(words(text), text).not.toContain("book design");
    expect(words("Brand book design. Book design.")).toContain("book design");
  });

  it("recognises websites and takeout from transferred titles without treating every café as a website", () => {
    for (const text of [
      "RISU — заказ кофе навынос на сайте кофейни",
      "RISU — Coffee Shop Website Design. Order for pickup",
    ]) {
      expect(words(text)).toEqual(expect.arrayContaining(["cafe website", "online ordering", "web design"]));
    }
    expect(words("Логотип и упаковка кофейни")).not.toContain("cafe website");
    expect(words("Café website")).not.toContain("online ordering");
    expect(words("Дизайн сайта кофейни без самовывоза")).not.toContain("online ordering");
  });

  it("uses only present details instead of the default preset", () => {
    const result = describeProject("📱 МОБИЛЬНОЕ  приложение для фитнеса, Android, тёмная тема");
    expect(result.tags).toContainEqual({ tag: "mobile app design", evidence: "МОБИЛЬНОЕ  приложение" });
    expect(result.tags).toContainEqual({ tag: "dark mode ui", evidence: "тёмная тема" });
    expect(result.tags.map(x => x.tag)).toEqual(["mobile app design", "fitness app", "android app design", "dark mode ui", "ui ux design"]);
  });
  it("supports mixed Russian, English and punctuation", () => {
    expect(words("UI/UX • мобильное приложение для банка, user flow и onboarding в Фигме"))
      .toEqual(expect.arrayContaining(["ui ux design", "user flow", "onboarding", "figma design", "mobile banking"]));
    expect(words("Brand identity for a café")).toContain("cafe branding");
  });
  it("does not infer a site from an app or a mobile bank from any fintech project", () => {
    const found = words("Fintech mobile app with a wallet and a menu");
    expect(found).toContain("fintech app");
    expect(found).toContain("digital wallet");
    expect(found).not.toContain("mobile banking");
    expect(found).not.toContain("web design");
    expect(found).not.toContain("menu design");
    expect(words("Брендинг для банка")).not.toContain("fintech app");
  });
  it("matches an illustration outside the 15 presets without suggesting unrelated templates", () => {
    const result = describeProject("Векторная иллюстрация к журнальной статье. Adobe Illustrator");
    expect(result.niche).toBeUndefined();
    expect(result.type).toBeUndefined();
    expect(result.tags.map(x => x.tag)).toEqual(["vector illustration", "editorial illustration", "illustration", "adobe illustrator"]);
  });
  it("honours explicit negation while allowing positive clauses", () => {
    expect(words("Лендинг без логотипа и анимации, с адаптивной вёрсткой. Иконок нет."))
      .toEqual(["landing page design", "web design", "responsive website"]);
    expect(words("No typography or logo but vector illustration. Without icons."))
      .toEqual(["vector illustration", "illustration"]);
    expect(words("Не использовал ни Figma, ни Photoshop. Логотипа нет."))
      .toEqual([]);
    expect(words("Не только айдентика, но и логотип")).toContain("visual identity");
    expect(words("Логотип без градиентов, не лендинг.")).toEqual(["logo design"]);
    expect(words("Лендинг без 3D, иллюстраций и логотипа.")).toEqual(["landing page design", "web design"]);
    expect(words("Не использовал Figma. Набор иконок в Illustrator.")).toEqual(["icon design", "adobe illustrator"]);
  });
  it("keeps the positive deliverables when an exclusion follows the keyword", () => {
    const cafe = ["cafe branding", "visual identity", "branding", "logo design", "menu design"];
    expect(words("Айдентика кофейни. Показаны логотип и меню. Упаковки в проекте нет.")).toEqual(cafe);
    expect(words("Coffee shop identity. Logo and menu. Packaging isn't part of this project.")).toEqual(cafe);
    const firm = ["branding", "stationery design"];
    expect(words("Брендинг юридической фирмы. Логотип не разрабатывал, только фирменные бланки, визитки.")).toEqual(firm);
    expect(words("Branding for a law firm. I didn’t design the logo, only stationery and business cards.")).toEqual(firm);
    expect(words("Логотип и айдентика для пекарни. Никаких визиток, упаковки, фирменных бланков."))
      .toEqual(["visual identity", "branding", "logo design"]);
    expect(words("Логотип и упаковку не делала.")).toEqual([]);
    expect(words("Logo and packaging were not included.")).toEqual([]);
    expect(words("Logo design was not requested. Packaging is not included.")).toEqual([]);
  });
  it("keeps a positive mention in another clause or when a property is negated", () => {
    expect(words("Логотип не в Figma, а в Sketch. Упаковка в проекте есть."))
      .toEqual(["logo design", "packaging design", "sketch app"]);
    expect(words("Logo is not red. Packaging is included.")).toEqual(["logo design", "packaging design"]);
    expect(words("Упаковки в проекте нет. Во втором проекте есть упаковка.")).toEqual(["packaging design"]);
    expect(words("Logo not included. Next project: logo.")).toEqual(["logo design"]);
  });
  it.each([
    ["Серия предметных фото для бренда косметики. Лёгкие тени и светлый фон.", "предметных фото"],
    ["Предметная съёмка для бренда косметики.", "Предметная съёмка"],
    ["Product photography for a cosmetics brand.", "Product photography"],
    ["A product photo shoot for a cosmetics brand.", "product photo shoot"],
  ])("recognises product photography without assuming a packaging design: %s", (source, evidence) => {
    expect(describeProject(source)).toEqual({ tags: [
      { tag: "product photography", evidence },
      { tag: "photography", evidence },
    ] });
  });
  it("distinguishes banner design from a campaign without banners", () => {
    const banners = ["banner ads", "banner design"];
    expect(words("Баннеры для рекламной кампании по продвижению крема для лица.")).toEqual(banners);
    expect(words("Рекламные баннеры")).toEqual(banners);
    expect(words("Advertising banners")).toEqual(banners);
    expect(words("Banner ads for a skin care brand")).toEqual(banners);
    expect(words("Баннер")).toEqual(["banner design"]);
    expect(words("A banner")).toEqual(["banner design"]);
    expect(words("Рекламная кампания без баннеров и предметной съёмки.")).toEqual([]);
    expect(words("Campaign without banners or product photos.")).toEqual([]);
    expect(words("Предметной съёмки не было. Рекламные баннеры не разрабатывал.")).toEqual([]);
    expect(words("Product photography is not included. Banner ads were not needed.")).toEqual([]);
  });
  it.each(["", "    ", "???", "123", "испекла пирог и готовлю кофе", "🤔", "John Doe. Random business.",
    "Happy applicationist, dialogos & webbing", "https://example.org/app/logo?q=bank test@figma.com @branding",
    "logo@example.test https://example.com/packaging-label/ coffee.com"])("avoids guessing from %s", source => {
    expect(describeProject(source)).toEqual({ tags: [] });
  });
  it("orders the match list consistently, keeps it unique and caps suggestions at 16", () => {
    const source = "Figma, Figma, figma, menu, Typography, Sketch app. " + cases.map(row => row[0]).join(". ");
    const tags = words(source);
    expect(tags).toHaveLength(16);
    expect(tags).toEqual(words(source));
    expect(new Set(tags).size).toBe(16);
    expect(tags[0]).not.toBe("figma design");
    expect(tags.every(tag => /^[a-z0-9 ]+$/.test(tag))).toBe(true);
    expect(words("Figma FigMa figma")).toEqual(["figma design"]);
    expect(words("a".repeat(10_000) + " logo")).toEqual([]);
  });
  it("distinguishes fashion identity from a shop or a title alone", () => {
    expect(words("Айдентика бренда уличной одежды. Логотип и лукбук. Без упаковки."))
      .toEqual(["fashion branding", "streetwear", "visual identity", "fashion brand", "lookbook", "branding", "logo design"]);
    expect(words("Independent streetwear brand")).toEqual(["streetwear", "fashion brand"]);
    expect(words("Айдентика бренда уличной одежды. Логотип и лукбук.")).toEqual(
      expect.arrayContaining(["streetwear", "fashion branding", "logo design", "lookbook"]));
    expect(words("Сайт бренда одежды")).not.toContain("fashion branding");
    expect(words("Сайт бренда одежды")).toContain("fashion website");
    expect(words("Streetwear branding, social media and a logo")).toContain("fashion branding");
  });
});

it.each([
  ["Карта музея со стрелкой", "map design"],
  ["Museum map without signage", "map design"],
  ["Музейная навигация", "wayfinding"],
  ["Экран входа", "login screen"],
  ["Карточки для маркетплейса", "product card design"],
  ["Каталог мебели", "catalog design"],
  ["Визуализация квартиры", "interior visualization"],
  ["Brand design", "branding"],
])("grounds short briefs in explicit work: %s", (text, tag) => {
  expect(words(text)).toEqual([tag]);
  expect(text).toContain(describeProject(text).tags[0].evidence);
});
it.each(["Карта банка", "Карта сайта", "Без карты музея", "museum", "No wayfinding", "https://example.com/map-design"])(
  "does not infer navigation work from %s", text => {
    expect(words(text)).not.toContain("map design");
    expect(words(text)).not.toContain("wayfinding");
  },
);
