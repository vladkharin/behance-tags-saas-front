export const caseTools = [
  {
    id: "titles", to: "/behance-title-generator", ru: "Названия", en: "Title generator",
    workshopRu: "Название", workshopEn: "Title",
    actionRu: "Придумать название", actionEn: "Write a project title",
    detailRu: "Сравните варианты и проверьте, как читаются первые слова.",
    detailEn: "Compare options and check what readers see first.",
    terms: "заголовок нейминг название генератор naming title generator",
  },
  {
    id: "description", to: "/behance-description-generator", ru: "Описание", en: "Description",
    workshopRu: "Описание", workshopEn: "Description",
    actionRu: "Собрать описание", actionEn: "Draft a description",
    detailRu: "Расскажите о задаче, своей роли, процессе и результате.",
    detailEn: "Turn your brief, role, process and outcome into a draft.",
    terms: "текст составить описание генератор writing description generator",
  },
  {
    id: "cover", to: "/behance-cover-checker", ru: "Обложка", en: "Cover",
    workshopRu: "Обложка", workshopEn: "Cover",
    actionRu: "Проверить обложку", actionEn: "Check a cover",
    detailRu: "Примерьте кадрирование и проверьте размер изображения.",
    detailEn: "Preview the crop and check image dimensions.",
    terms: "обложка обложки картинка превью cover thumbnail",
  },
  {
    id: "tags", to: "/behance-tag-generator", ru: "Подбор тегов", en: "Tag generator",
    actionRu: "Подобрать теги", actionEn: "Find relevant tags",
    detailRu: "Опишите проект, отберите подходящие фразы и скопируйте их.",
    detailEn: "Describe your project, choose relevant phrases and copy them.",
    terms: "теги тэги генератор тегов ключевые слова keywords tag generator",
  },
  {
    id: "audit", to: "/behance-project-audit", ru: "Аудит", en: "Audit",
    workshopRu: "Аудит", workshopEn: "Audit",
    actionRu: "Проверить кейс", actionEn: "Audit a project",
    detailRu: "Сверьте название, описание, теги и обложку перед публикацией.",
    detailEn: "Review your title, description, tags and cover before publishing.",
    terms: "аудит проверка кейса чеклист чек-лист ошибки audit checklist",
  },
  {
    id: "competitors", to: "/behance-competitor-analysis", ru: "Сравнение", en: "Compare",
    workshopRu: "Конкуренты", workshopEn: "Competitors",
    actionRu: "Сравнить конкурентов", actionEn: "Compare competitors",
    detailRu: "Выберите работы из коллекции или добавьте свои и сравните теги.",
    detailEn: "Choose from the collection or add your own references to compare tags.",
    terms: "анализ конкуренты конкурентов сравнение референсы competitor analysis",
  },
] as const;

export const workshopTools = caseTools.filter(tool => tool.id !== "tags");

export function findCaseTools(query: string, en: boolean) {
  const tokens = query.toLowerCase().trim().split(/\s+/);
  return caseTools.filter(tool => {
    const text = en ? tool.actionEn + " " + tool.detailEn : tool.actionRu + " " + tool.detailRu;
    const words = ("behance биханс " + text + " " + tool.terms).toLowerCase();
    return tokens.every(token => words.includes(token));
  });
}
