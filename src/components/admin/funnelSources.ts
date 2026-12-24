const sourceLabels: Record<string, string> = {
  google: "Google: поисковый переход",
  yandex: "Яндекс: поисковый переход",
  direct: "Прямой / источник не передан",
  referral: "Другие сайты",
  campaign: "Кампания / размеченный переход",
  "dsgners-stats": "Dsgners · статистика Behance",
  "dsgners-diary": "Dsgners · дневник позиций",
  "dsgners-control": "Dsgners · контрольный поиск",
  "telegram-review": "Telegram · разбор от Влада",
  "telegram-cover": "Telegram · авторазбор обложки",
  "unikist": "Unikist",
  "product-radar": "Product Radar",
  "toools": "TOOOLS.design",
  dsgners: "Dsgners · статистика, дневник и контрольный поиск",
  "dsgners-case-presentation": "Dsgners: оформление SaaS-кейса",
  "dsgners-uiux-query-selection": "Dsgners: подбор UI/UX-фраз",
  "dsgners-coffee-tags": "Dsgners: теги для упаковки кофе",
  "dsgners-schedule": "Dsgners · описание редизайна расписания",
  "dsgners-slot": "Dsgners · название кейса Slot",
  "dprofile-slot": "Dprofile · название кейса Slot",
  "compare-telegram": "Сравнение · Telegram",
  "compare-course": "Сравнение · обучение",
  "compare-article": "Сравнение · Dsgners",
  "rank-behance": "BeRanked · Behance · Кейс",
  "rank-tg-01": "BeRanked · Telegram · 01",
  "rank-tg-02": "BeRanked · Telegram · 02",
  "rank-tg-03": "BeRanked · Telegram · 03",
  "rank-tg-04": "BeRanked · Telegram · 04",
  "rank-tg-05": "BeRanked · Telegram · 05",
  "compare-share": "Сравнение · поделились",
  "behance-slot": "Behance · название кейса Slot",
  "dsgners-lookbook": "Dsgners · лукбук",
  "dprofile-lookbook": "Dprofile · лукбук",
  "behance-lookbook": "Behance · лукбук",
  "cyrillicdesign-lookbook": "дизайнерс.сайты · лукбук",
  behance: "Behance: UI/UX-кейс BeRanked",
  dprofile: "Dprofile: UI/UX-кейс BeRanked",
};

export function sourceLabel(source: string): string {
  if (/^site-[0-9]{3}$/.test(source)) return "Площадка №" + source.slice(5);
  return Object.hasOwn(sourceLabels, source)
    ? sourceLabels[source]
    : "Источник не определён";
}
