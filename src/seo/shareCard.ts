// Fixed, public examples only. Do not copy a visitor's input, query or fragment into previews.
const artwork = {
  "/": ["home", "Кейс для Behance — от идеи до публикации", "Behance projects — prepare and track your work"],
  "/behance-tag-generator": ["tags", "Теги по описанию проекта — streetwear, branding и lookbook", "Tags from a description — streetwear, branding and lookbook"],
  "/behance-title-generator": ["title", "Название кейса на примере упаковки кофе Linea", "Project titles using Linea coffee packaging as an example"],
  "/behance-description-generator": ["description", "Описание проекта — от заметок к кейсу", "Turn notes into a project description"],
  "/behance-cover-checker": ["cover", "Проверка кадрирования обложки Behance", "Preview the crop of a Behance cover"],
  "/behance-project-audit": ["audit", "Аудит кейса — повтор тега UI Design выделен для удаления", "Project audit — a duplicate UI Design tag is crossed out"],
  "/behance-competitor-analysis": ["compare", "Сравнение проектов — общий тег coffee packaging у двух работ", "Project comparison — two projects share the tag coffee packaging"],
} as const;

export function shareCard(pathname: string, language: "ru" | "en") {
  const [name, ru, en] = Object.hasOwn(artwork, pathname)
    ? artwork[pathname as keyof typeof artwork]
    : artwork["/"];
  return {
    path: `/images/share/v2/${name}-${language}.png`,
    alt: `BeRanked. ${language === "en" ? en : ru}`,
  };
}
