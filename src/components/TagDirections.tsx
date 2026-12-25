import { Link } from "react-router-dom";

const directions = {
  "ui-ux-design": {
    ru: "Интерфейсы и приложения", en: "UI/UX and apps",
    titleRu: "Сервис доставки или его промосайт?",
    titleEn: "Delivery app or promotional site?",
    ruExample: "Покажите выбор адреса, ошибку оплаты и повторный заказ. Для такой последовательности подойдут food delivery app и checkout flow. Если в кейсе только один экран с описанием сервиса и кнопкой установки, начните с landing page.",
    enExample: "Show address selection, a payment error and a repeat order. For this sequence, try food delivery app and checkout flow. If the project only shows a page describing the service with a download button, start with landing page.",
    next: "web-design-landing",
  },
  "branding-identity": {
    ru: "Айдентика и логотипы", en: "Branding and logos",
    titleRu: "Как описать айдентику кофейни на пачке кофе?",
    titleEn: "How do you tag a café identity shown on a coffee bag?",
    ruExample: "Когда знак, шрифт и палитра повторяются в меню, на вывеске и стакане, попробуйте coffee branding и visual identity. Если основная работа в том, как покупатель различает сорта по цвету и надписям на пакете, точнее будет coffee packaging.",
    enExample: "If the mark, type and palette recur on menus, signs and cups, try coffee branding and visual identity. If the design helps shoppers distinguish blends by the colors and labels on the bag, coffee packaging is more specific.",
    next: "packaging-label",
  },
  "3d-motion-graphics": {
    ru: "3D и моушн", en: "3D and motion",
    titleRu: "Что вы сделали для ролика о парфюме?",
    titleEn: "What did you make for the fragrance spot?",
    ruExample: "Если вы настроили стекло, блики и траекторию камеры, покажите кадр до и после настройки света. Для статичного кадра подходит product rendering, для ролика с движением флакона — product animation. Чужая этикетка в кадре сама по себе не повод добавлять label design.",
    enExample: "If you created the glass material, reflections and camera path, show the scene before and after lighting. Try product rendering for a still or product animation for a moving bottle. A label supplied by the client does not make this a label design project.",
    next: "packaging-label",
  },
  "web-design-landing": {
    ru: "Сайты и лендинги", en: "Websites and landing pages",
    titleRu: "Зачем посетитель открывает страницу курса?",
    titleEn: "Why does someone open the course page?",
    ruExample: "Если посетитель сравнивает программу и тарифы, а затем оставляет заявку, покажите путь от первого экрана до формы. Подойдут course landing page и responsive web design, если видны обе версии. Если студент уже учится и отслеживает прогресс в кабинете, рассмотрите dashboard design.",
    enExample: "If visitors compare the syllabus and prices before signing up, show the page from the headline to the form. Try course landing page and, if both layouts are shown, responsive web design. For a student tracking progress after enrollment, consider dashboard design.",
    next: "ui-ux-design",
  },
  "packaging-label": {
    ru: "Упаковка и этикетки", en: "Packaging and labels",
    titleRu: "Этикетка или визуализация бутылки?",
    titleEn: "Bottle label or product visualization?",
    ruExample: "Для линейки соков разложите этикетки рядом. Покажите, как на полке читаются вкус и объём, а затем дайте крупный план типографики. В таком кейсе уместны beverage packaging и label design. Если макет дал клиент, а вы создали рекламный кадр, выберите фразы про визуализацию.",
    enExample: "Line up the juice labels. Show how flavor and volume read on the shelf, then zoom in on the typography. Try beverage packaging and label design. If the client supplied the artwork and you made the campaign image, choose rendering terms instead.",
    next: "3d-motion-graphics",
  },
} as const;

type Direction = keyof typeof directions;
const keys = Object.keys(directions) as Direction[];

export function DirectionLinks({ en }: { en: boolean }) {
  return (
    <nav aria-labelledby="tag-directions" className="flex flex-wrap items-baseline gap-x-5 gap-y-3 text-sm">
      <h2 className="font-bold" id="tag-directions">{en ? "Tag examples by project" : "Примеры тегов по типу проекта"}</h2>
      {keys.map(slug => (
        <Link key={slug} to={`/tags/${slug}`} className="underline underline-offset-4 hover:text-behance-blue focus-visible:outline-offset-4">
          {en ? directions[slug].en : directions[slug].ru}
        </Link>
      ))}
    </nav>
  );
}

export function DirectionComparison({ slug, en }: { slug: string; en: boolean }) {
  const key = keys.find(k => k === slug);
  if (!key) return null;
  const item = directions[key];
  const next = directions[item.next];
  return (
    <section aria-labelledby="compare-direction" className="space-y-3 border-y border-white/15 py-6">
      <h2 id="compare-direction" className="text-xl font-bold">{en ? item.titleEn : item.titleRu}</h2>
      <p className="max-w-prose text-sm leading-6 text-white/80">{en ? item.enExample : item.ruExample}</p>
      <Link to={`/tags/${item.next}`} className="inline-block py-1 text-sm font-bold text-blue-300 underline underline-offset-4 hover:text-white">
        {en ? `Compare tag examples for ${next.en}` : `Сравнить с примерами из раздела «${next.ru}»`}
      </Link>
    </section>
  );
}
