import { describe, expect, it } from "vitest";
import { auditTopics } from "../utils/auditTopics";

const empty = { title: "", description: "", tags: [] as string[], field: "", caption: "" };
const title = "Tierra — упаковка кофе";
const review = (facts: Partial<typeof empty>, en = false) => auditTopics({ ...empty, title, ...facts }, en);

describe("auditTopics", () => {
  it("uses the supplied wording when the description points to a different project", () => {
    const data = {
      description: "Я разработала мобильное банковское приложение с графиками расходов.",
      tags: ["coffee packaging", "packaging design", "coffee", "label design", "branding", "illustration"],
      caption: "Пакеты кофе с цветными этикетками",
    };
    expect(review(data)).toEqual([{
      id: "description", field: "description",
      text: "Как связаны «Tierra — упаковка кофе» в названии и «мобильное банковское приложение» в описании?",
    }]);
    expect(review({ ...data, description: "Я разработала упаковку для трёх сортов кофе." })).toEqual([]);
  });

  it("asks one question about a stale title when the remaining fields agree", () => {
    const result = review({
      description: "Mobile banking app", field: "UI/UX", tags: ["app design", "Figma"], caption: "Фото интерфейса",
    }, true);
    expect(result).toHaveLength(1);
    expect(result[0].field).toBe("title");
    expect(result[0].text).toBe("How does “Tierra — упаковка кофе” in the title relate to “Mobile banking app” in the description?");
  });

  it("points to one specific stray tag, even among related tags, and never rewrites the input", () => {
    const data = { ...empty, title, tags: ["coffee packaging", "app design", "App Design", "UI/UX", "Adobe Illustrator"] };
    const original = structuredClone(data);
    const result = auditTopics(data, false);
    expect(result.map(item => item.field)).toEqual(["tags"]);
    expect(result[0].text).toContain("«app design» в тегах");
    expect(data).toEqual(original);
    expect(auditTopics(data, true).map(item => item.id)).toEqual(result.map(item => item.id));
  });

  it("distinguishes a selected field from the user's cover caption and never claims image analysis", () => {
    const data = { field: "UI/UX Design", caption: "Фото интерфейса" };
    const result = review(data);
    expect(result.map(item => item.field)).toEqual(["field", "caption"]);
    expect(result[0].text).toContain("«UI/UX Design» в направлении");
    expect(result[1].text).toContain("«Фото интерфейса» в вашей подписи к обложке");
    expect(review(data, true)[1].text).toContain("“Фото интерфейса” in your cover caption");
    expect(result.every(item => item.text.endsWith("?"))).toBe(true);
    expect(new Set(result.map(item => item.id)).size).toBe(result.length);
  });

  it("can compare facts without a title, including a direction and a manual caption", () => {
    expect(review({ title: "", description: "Дизайн интерьера ресторана", tags: ["website design"] })[0].field).toBe("tags");
    expect(review({ title: "", field: "Packaging", caption: "Screenshot of the app interface" }, true)[0].field)
      .toBe("caption");
    expect(review({ title: "", field: "Packaging", caption: "Photo of the interface" }, true)[0]?.field)
      .toBe("caption");
  });

  it.each([
    "без мобильного приложения", "Не разрабатывала мобильное приложение", "Мобильное приложение не входило в проект",
    "Мобильное приложение для банка не входило в проект.", "Отказались от приложения банка",
    "No mobile banking app", "Without app design", "UI design was not included",
    "I didn't design a mobile banking app.", "Mobile banking app wasn’t part of this project.",
    "Mobile banking app was out of scope", "We ruled out mobile app design",
  ])("ignores an excluded deliverable: %s", description => {
    expect(review({ description })).toEqual([]);
  });

  it("can still see a positive mention after a negative clause", () => {
    expect(review({ description: "No packaging. I built a mobile banking app for iOS." })[0].field).toBe("description");
    expect(review({ caption: "Не упаковка, а фото интерфейса" })[0].field).toBe("caption");
  });

  it.each([
    "Приложение к договору", "Полный список в приложении", "Банка кофе", "Пачкаю руки краской",
    "See the application form", "My application for a design job", "Sustainable materials",
    "Смотрите на нашем сайте", "Visit our website", "https://example.test/website/app", "app@example.test",
    "Apparel design", "Bank", "Кофейня", "Graphic Design", "UIllustrations",
  ])("avoids guessing from ambiguous, incidental or unrelated wording: %s", description => {
    expect(review({ description })).toEqual([]);
  });

  it("does not mistake an interface label, a white label product or an appendix for packaging or an app", () => {
    expect(review({
      title: "Banking dashboard", description: "A new label for the search field",
      tags: ["white label design", "UI labels", "record label design", "dashboard design", "box", "checkbox"],
    })).toEqual([]);
    expect(review({ description: "Дизайн приложения к договору" })).toEqual([]);
  });

  it("accepts multiple disciplines when the author connects them", () => {
    expect(review({
      description: "I designed coffee packaging and a mobile app for the same brand.",
      tags: ["app design", "packaging", "illustration", "branding"], field: "User Experience",
      caption: "Фото интерфейса",
    })).toEqual([]);
    expect(review({
      title: "Упаковка и сайт", description: "Дизайн упаковки кофе", field: "Web Design", tags: ["coffee packaging"],
      caption: "Упаковка и экран сайта",
    })).toEqual([]);
  });

  it("accepts bilingual equivalents and general tools and styles", () => {
    expect(review({
      description: "Coffee packaging with illustrated labels.", field: "Packaging",
      tags: ["coffee packaging", "branding", "типографика", "photoshop", "3d illustration", "product photography"],
      caption: "Банка кофе с этикеткой",
    })).toEqual([]);
    expect(review({
      title: "Mobile banking app", description: "Дизайн интерфейса банка", field: "UI/UX",
      tags: ["app design", "mobile banking", "Figma", "dark mode UI"], caption: "Экран приложения банка",
    })).toEqual([]);
    expect(review({ title: "Дизайн книги", tags: ["book design", "illustration", "print design"], field: "Editorial" }))
      .toEqual([]);
  });

  it("leaves missing information and weak evidence to the other checks", () => {
    expect(auditTopics(empty, false)).toEqual([]);
    expect(review({ title: "Studio 57", tags: ["Illustration", "coffee", "architecture", "design"] })).toEqual([]);
    expect(review({ tags: ["", "coffee", "#coffee", "coffee"] })).toEqual([]);
  });

  it("quotes only a relevant fragment from a long description, with no email, URL or invented values", () => {
    const description = "contact@example.com — https://example.com/packaging. We designed a mobile banking app with spending charts.";
    const [item] = review({ description }, true);
    expect(item.text).toContain("“mobile banking app”");
    expect(item.text).not.toMatch(/@|https?:|example\.com|\d/);
    expect(item.text.length).toBeLessThan(140);
    expect(item.text.endsWith("?")).toBe(true);
  });
});
