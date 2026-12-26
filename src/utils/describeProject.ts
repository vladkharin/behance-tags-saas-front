/** A matched phrase is for local display only. Never include it in analytics or URLs. */
export type ProjectDescription = {
  tags: { tag: string; evidence: string }[];
  niche?: string;
  type?: number;
};

// Rules work on lower-case words separated by spaces. The boundary check below
// handles Cyrillic too (JS \b treats Cyrillic letters as non-word characters).
const signals = {
  mobile: /мобильн[а-я]* (?:банковск[а-я]* |финансов[а-я]* |продуктов[а-я]* )?(?:приложени[а-я]*|банк[а-я]*|интерфейс[а-я]*)|mobile (?:banking |shopping |finance |fitness |fintech )?(?:app(?:lication)?s?|ui|design)|приложени[а-я]* (?:для |под )?(?:телефон[а-я]*|смартфон[а-я]*|ios|android)|мобилк[аиу]/,
  app: /apps?|applications?|приложени[а-я]*/,
  webapp: /веб ?приложени[а-я]*|web ?app(?:lication)?s?/,
  dashboard: /дашборд[а-я]*|дэшборд[а-я]*|панел[ьи] (?:управления|аналитики|администратора)|админк[аиу]|dashboards?|admin panel/,
  system: /дизайн ?систем[а-я]*|design systems?/,
  components: /компонент(?:ы|ов|ами|а|ах)?|components?|ui ?kit|юи кит/,
  tokens: /дизайн ?токен[а-я]*|design tokens?/,
  ui: /ui ux|ux ui|ui|ux|интерфейс[а-я]*|user interface|user experience/,
  ios: /ios|айос|iphone|айфон[а-я]*/,
  android: /android|андроид[а-я]*/,
  bank: /банковск[а-я]*|бан(?:к|ка|ку|ке|ком|ков|кинг[а-я]*)|banking|banks?/,
  finance: /финтех[а-я]*|финанс[а-я]*|fintech|finance|financial/,
  wallet: /кошелек|кошельк[а-я]*|wallets?/,
  transfers: /денежн[а-я]* перевод[а-я]*|перевод[а-я]* (?:денег|средств)|перевод(?:ы|ов|ами)|money transfers?|bank transfers?/,
  payments: /платеж[а-я]*|payments?/,
  fitness: /фитнес[а-я]*|трениров[а-я]*|fitness|workouts?/,
  medical: /медицин[а-я]*|клиник[а-я]*|healthcare|medical|health/,
  food: /доставк[а-я]* еды|food delivery/,
  travel: /путешестви[а-я]*|туризм[а-я]*|travel|tourism/,
  charts: /график|график(?:и|ов|а|ами|ах)? (?:расходов|данных|доходов|продаж)|график(?:и|ов|ами|ах)|диаграмм[а-я]*|визуализаци[а-я]* данных|charts?|graphs?|data visuali[sz]ation/,
  dark: /темн[а-я]* (?:тем[а-я]*|режим[а-я]*|интерфейс[а-я]*)|dark (?:mode|theme|ui)/,
  flow: /пользовательск[а-я]* сценари[а-я]*|юзер ?флоу|user flows?|user journeys?/,
  onboard: /онбординг[а-я]*|onboarding/,
  prototype: /прототип[а-я]*|prototyp(?:e|es|ing)/,
  wireframe: /вайрфрейм[а-я]*|wirefram(?:es?|ing)/,
  icons: /икон(?:к[а-я]*|ок)|icons?|iconography/,
  saas: /saas/,
  landing: /л[еэ]ндинг[а-я]*|одностраничн[а-я]* сайт[а-я]*|landing ?pages?/,
  store: /интернет ?магазин[а-я]*|онлайн ?магазин[а-я]*|online (?:store|shop)s?|e ?commerce (?:website|site)s?|web ?shops?/,
  shop: /магазин[а-я]*|маркетплейс[а-я]*|e ?commerce|shopping|marketplaces?/,
  fashion: /одежд[а-я]*|fashion|clothing|apparel/,
  apparelBrand: /бренд[а-я]* (?:уличн[а-я]* |спортивн[а-я]* |женск[а-я]* |мужск[а-я]* )?одежд[а-я]*|(?:fashion|clothing|street ?wear|apparel) brand(?:s|ing)?/,
  streetwear: /стрит ?вир[а-я]*|стрит ?веар[а-я]*|street ?wear|уличн[а-я]* одежд[а-я]*/,
  lookbook: /лукбук[а-я]*|look ?books?/,
  merch: /мерч(?:а|ем|у)?|merch(?:andise)?/,
  tshirt: /футбол(?:к[а-я]*|ок)|t ?shirts?/,
  estate: /недвижимост[а-я]*|жил[а-я]* комплекс[а-я]*|real estate/,
  education: /онлайн ?школ[а-я]*|онлайн ?курс[а-я]*|обучени[а-я]*|образовательн[а-я]*|online (?:school|course)s?|education(?:al)?|e ?learning/,
  portfolio: /портфолио|portfolios?/,
  site: /сайт(?:а|у|ом|е|ы|ов)?|веб ?дизайн[а-я]*|web ?(?:design|sites?)|веб ?сайт[а-я]*/,
  responsive: /мобильн[а-я]* адаптаци[а-я]*|адаптивн[а-я]* (?:верстк[а-я]*|дизайн[а-я]*)|адаптив[а-я]*|responsive(?: (?:web )?design)?/,
  product: /карточ[а-я]* товар[а-я]*|страниц[а-я]* товар[а-я]*|product (?:detail )?(?:page|card)s?/,
  pickup: /заказ[а-я]* (?:кофе |еды |напитков )?(?:с собой|навынос)|самовывоз[а-я]*|click and collect|(?:pickup|takeaway|takeout) orders?|order (?:ahead|for pickup)/,
  checkout: /оформлени[а-я]* заказ[а-я]*|checkout/,
  identity: /айдентик[а-я]*|фирменн[а-я]* стил[а-я]*|визуальн[а-я]* идентичност[а-я]*|(?:brand|visual|corporate) identity|identity/,
  branding: /(?:ре)?брендинг[а-я]*|(?:re)?branding|brand design/,
  logo: /логотип[а-я]*|лого|logos?|logotype/,
  guide: /бренд ?бук[а-я]*|гайдлайн[а-я]*|brand (?:book|guidelines?)/,
  strategy: /стратеги[а-я]* бренд[а-я]*|бренд стратеги[а-я]*|brand strategy/,
  stationery: /визит[а-я]*|бланк[а-я]*|business cards?|stationery/,
  wordmark: /словесн[а-я]* знак[а-я]*|wordmarks?/,
  cafe: /кофейн(?:я|и|ю|е|ей|ях)?|кафе|cafes?|coffee shops?/,
  restaurant: /ресторан[а-я]*|restaurants?/,
  menu: /меню|menus?/,
  map: /карт[аыуе] (?:для )?(?:музе[яе][а-я]*|метро|парк[а-я]*|город[а-я]*|маршрут[а-я]*|выставк[а-я]*)|схем[а-я]* (?:метро|музея|проезда)|(?:museum|metro|subway|city|park|visitor|route) maps?|map design|illustrated maps?/,
  wayfinding: /way ?finding|музейн[а-я]* навигаци[а-я]*|навигаци[а-я]* (?:в |для |по )?музе[а-я]*/,
  login: /экран[а-я]* (?:входа|авторизации|логина)|(?:sign ?in|login) screens?/,
  listing: /карточ(?:ка|ек|ки|ку|ках|ке) (?:товар[а-я]* )?(?:на |для )?(?:маркетплейс[а-я]*|озон[а-я]*|ozon|wildberries|wb)|marketplace product cards?/,
  catalogue: /(?:дизайн |верстка )?каталог[а-я]* (?:мебели|одежды|продукции|товаров)|(?:furniture|product|fashion) catalog(?:ue)?s?|catalog(?:ue)? design/,
  archviz: /(?:3d )?(?:визуализаци[а-я]*|рендер[а-я]*) (?:квартир[а-я]*|интерьер[а-я]*)|interior (?:visuali[sz]ation|render(?:ing)?s?)/,
  sign: /вывес[а-я]*|signage/,
  pack: /упаков[а-я]*|пачк[а-я]*|packaging|package design|coffee bags?/,
  coffee: /кофе|кофейн(?:ый|ых|ая|ого|ой|ое|ую)|coffee(?! +shop)/,
  cosmetic: /косметик[а-я]*|косметическ[а-я]*|уходов[а-я]*|cosmetics?|skin ?care/,
  label: /этикет[а-я]*|labels?/,
  box: /короб[а-я]*|box(?:es)?/,
  bottle: /флакон[а-я]*|бутыл[а-я]*|bottles?/,
  eco: /экологичн[а-я]*|экодизайн[а-я]*|sustainable|eco friendly/,
  three: /3d|3д|трехмерн[а-я]*/,
  render: /предметн[а-я]* (?:визуализаци[а-я]*|рендер[а-я]*)|(?:рендер[а-я]*|визуализаци[а-я]*) (?:продук[цт][а-я]*|товар[а-я]*|флакон[а-я]*|бутыл[а-я]*|упаков[а-я]*)|product (?:render(?:s|ing)?|visuali[sz]ation)/,
  rendered: /рендер[а-я]*|render(?:s|ed|ing)?/,
  studio: /студийн[а-я]* (?:свет[а-я]*|освещени[а-я]*)|studio lighting/,
  abstract: /абстрак[а-я]*|abstract/,
  geometric: /геометрич[а-я]*|geometric/,
  glass: /стекл[а-я]*|glass/,
  motion: /моуш[е]?н[а-я]*(?: график[а-я]*)?|motion (?:graphics?|design)/,
  animation: /анимаци[а-я]*|анимированн[а-я]*|animations?|animated/,
  two: /2d|2д|двухмерн[а-я]*|двумерн[а-я]*/,
  loop: /зациклен[а-я]*|луп[а-я]*|loops?|looping/,
  character: /персонаж[а-я]*|characters?/,
  watercolor: /акварел[а-я]*|watercolou?r/,
  mascot: /маскот[а-я]*|mascots?/,
  book: /облож[а-я]* (?:для )?книг[а-я]*|книжн[а-я]* облож[а-я]*|book covers?/,
  bookDesign: /дизайн(?:а|у|ом|е)? книги?|book design/,
  album: /облож[а-я]* (?:для )?(?:альбом[а-я]*|сингл[а-я]*)|album (?:cover|artwork|art)/,
  illustration: /иллюстраци[а-я]*|illustrations?|illustrated/,
  vector: /векторн[а-я]*|vector/,
  editorial: /редакционн[а-я]*|журнал[а-я]*|editorial|magazines?/,
  poster: /афиш[а-я]*|постер[а-я]*|плакат[а-я]*|posters?/,
  banner: /баннер(?:а|ы|ов|ах|у|ом|ами|ам)?|banners?(?: ads?)?/,
  bannerAd: /рекламн[а-я]* баннер[а-я]*|баннер[а-я]* для рекламн[а-я]* кампани[а-я]*|(?:ad|advertising) banners?|banner ads?/,
  infographic: /инфографик[а-я]*|infographics?/,
  print: /полиграфи[а-я]*|печат[а-я]*|print design/,
  type: /типографик[а-я]*|типографск[а-я]*|typography|typographic/,
  lettering: /леттеринг[а-я]*|lettering/,
  pastel: /пастельн[а-я]* (?:тон[а-я]*|цвет[а-я]*|палитр[а-я]*)|pastel colou?rs?/,
  minimal: /минималис[а-я]*|минимализм[а-я]*|minimal(?:ist|ism)?/,
  photos: /фотограф[а-я]*|фотосъем[а-я]*|photograph(?:y|er)|photo shoot/,
  productPhotos: /предметн[а-я]* (?:фото|фотографи[а-я]*|(?:фото)?съемк[а-я]*)|(?:фото|фотографи[а-я]*|фотосъемк[а-я]*) товар(?:ов|а)|product (?:photo ?shoots?|photography|photographs?|photos?)/,
  interior: /интерьер[а-я]*|interiors?/,
  architecture: /архитектур[а-я]*|architecture|architectural/,
  game: /игров[а-я]* интерфейс[а-я]*|game ui|game design|дизайн игр[ыа]?/,
  social: /соц ?сет[а-я]*|социальн[а-я]* сет[а-я]*|social media|smm/,
  presentation: /презентаци[а-я]*|presentation[s]?|pitch deck/,
  figma: /figma|фигм[аеыуой]*/,
  blender: /blender|блендер[а-я]*/,
  cinema: /cinema 4d|c4d/,
  octane: /octane/,
  illustrator: /illustrator/,
  photoshop: /photoshop|фотошоп[а-я]*/,
  afterEffects: /after effects/,
  sketchapp: /в sketch|in sketch|sketch app/,
  max: /3ds max|3д макс/,
  tilda: /tilda|тильд[а-я]*/,
  webflow: /webflow/,
} as const;

type Key = keyof typeof signals;
const rules = (Object.keys(signals) as Key[]).map(key => ({
  key, expression: new RegExp(`(?:^|[^a-zа-я0-9])(${signals[key].source.replace(/ (?![?+*])/g, " +")})(?![a-zа-я0-9])`, "g"),
}));

// Restrict the suffix to explicit exclusions. "Логотип не в Figma" and
// "Logo is not red" still describe a logo. Apostrophes normalize to spaces.
function excludedAfter(rest: string) {
  const suffix = rest.replace(/^ +(?:и|или|and|or) +[а-яa-z0-9]+/, "");
  const ru = suffix.replace(/^ +в +(?:этом +)?(?:проекте|кейсе)(?= )/, "");
  if (/^ +(?:нет|отсутству[а-я]*|исключен[а-я]*)(?:[ |,]|$)/.test(ru)) return true;
  if (/^ +не +(?:был[аои]?|будет|нуж(?:ен|на|но|ны)|разрабатыва[а-я]*|разработан[а-я]*|делал[аи]?|создавал[аи]?|предусмотрен[а-я]*|вход[ия][а-я]*|показан[а-я]*|включен[а-я]*)(?:[ |,]|$)/.test(ru)) return true;
  return /^ +(?:design +)?(?:(?:(?:is|are|was|were) +)?not|(?:isn|aren|wasn|weren) +t) +(?:included|designed|created|needed|shown|requested|in +(?:this|the) +(?:project|case)|part +of)(?:[ |,]|$)/.test(suffix);
}

function phrases(source: string) {
  // Keep offsets aligned with the original. Each normalized character maps to a
  // single UTF-16 unit, including separators such as the slash in "UI/UX".
  const normalized = source
    .replace(/\S+/gu, word =>
      /@|https?:\/\/|www\.|[a-z0-9]\.[a-z]{2,}(?:\/|$)/i.test(word) ? "|".repeat(word.length) : word)
    .replace(/[A-ZА-ЯЁÉéё]/g, c => c === "Ё" || c === "ё" ? "е" : c === "é" || c === "É" ? "e" : c.toLowerCase())
    .replace(/[;.!?\n]/g, "|")
    .replace(/[^a-zа-я0-9|,]/g, " ");
  // Ignore a negated clause up to a separator or contrast. Keep offsets for
  // evidence and inspect postpositive negations against the unmasked string.
  let negated = false;
  let negativeList = false;
  const clean = normalized.replace(/[a-zа-я0-9]+|[|,]/g, (word, index: number) => {
    const next = normalized.slice(index + word.length);
    // Keep an enumeration together, e.g. "без логотипа, меню и вывески".
    if (word === "|" || /^(но|зато|а|кроме|с|со|вместо|только|but|with|instead|however|only)$/.test(word)) {
      negated = false;
      negativeList = false;
    }
    if (word === "," && !negativeList && !/^ +(?:[а-яa-z0-9]+ +){0,2}(?:и|или|or|and) /.test(next)) negated = false;
    if (word === "никаких") negativeList = true;
    if (/^(без|нет|никак[а-я]*|не|ни|no|not|without|excluding|except|never)$/.test(word) &&
        !/^ +(только|only)(?:[ |,]|$)/.test(next)) negated = true;
    if (word === "instead" && /^ +of /.test(next)) negated = true;
    if (/^(didn|don|doesn|haven|hasn)$/.test(word) && /^ +t /.test(next)) negated = true;
    return negated ? "|".repeat(word.length) : word;
  });
  const result: Partial<Record<Key, string>> = {};
  for (const { key, expression } of rules) {
    for (const hit of clean.matchAll(expression)) {
      const end = hit.index + hit[0].length;
      if (excludedAfter(normalized.slice(end))) continue;
      // "Brand book design" and "look book design" describe different deliverables.
      if (key === "bookDesign" && hit[1].startsWith("book") &&
          /(?:^|[^a-zа-я0-9])(?:brand|look) +$/.test(clean.slice(0, end - hit[1].length))) continue;
      if (hit[1].length > 48 || /[^a-zа-я0-9 éё/–—‑‐.-]/i.test(source.slice(end - hit[1].length, end))) continue;
      result[key] = source.slice(end - hit[1].length, end);
      break;
    }
  }
  return result;
}

/** Rank the described deliverable first, then its details, then the software used. */
export function describeProject(text: string): ProjectDescription {
  const s = phrases(text.slice(0, 10_000));
  const options = new Map<string, { evidence: string; score: number }>();
  const add = (tag: string, evidence: string | undefined, score = 5) => {
    if (evidence && score > (options.get(tag)?.score ?? 0)) options.set(tag, { evidence, score });
  };
  const presets: { niche: string; type: number; score: number }[] = [];
  function preset(niche: string, type: number, score: number) {
    presets.push({ niche, type, score });
  }

  const mobile = s.mobile || (s.app && (s.ios || s.android));
  const app = mobile || s.app || s.webapp;
  const bank = s.bank || s.finance;
  const ui = app || s.ui || s.dashboard || s.system;
  const site = s.site || s.store || s.landing;
  const brand = s.identity || s.branding;
  const apparel = s.apparelBrand || s.streetwear || s.fashion;
  const pack = s.pack || s.box || s.label || s.bottle;
  const photos = s.productPhotos || s.photos;

  if (mobile) preset("ui-ux-design", 0, 9);
  if (s.webapp || s.dashboard) preset("ui-ux-design", 1, 9);
  if (s.system) preset("ui-ux-design", 2, 10);
  add("mobile app design", mobile, 10);
  add("web app design", s.webapp, 10);
  add("design system", s.system, 10);
  add(s.saas ? "saas dashboard" : "dashboard design", s.dashboard, 9);
  add("ui ux design", s.ui || ui, s.ui ? 8 : 4);
  if (app) {
    add("fintech app", bank, 9);
    add("ecommerce app", s.shop || s.store, 9);
    add("fitness app", s.fitness, 9);
    add("healthcare app", s.medical, 9);
    add("education app", s.education, 9);
    add("food delivery app", s.food, 9);
    add("travel app", s.travel, 9);
  }
  if (mobile) add("mobile banking", s.bank, 10);
  if (s.wallet && ui) add("digital wallet", s.wallet, 8);
  if (bank || s.wallet) add("money transfer", s.transfers);
  if (ui) add("payment ui", s.payments);
  add("ios design", s.ios);
  add("android app design", s.android);
  add("design tokens", s.tokens);
  add("ui components", s.components);
  add("data visualization", s.charts, 7);
  add("dark mode ui", s.dark);
  add("user flow", s.flow);
  add("onboarding", s.onboard);
  add("prototyping", s.prototype);
  add("wireframing", s.wireframe);
  add("icon design", s.icons);

  if (s.landing) preset("web-design-landing", 0, 10);
  if (s.store || (s.site && s.shop)) preset("web-design-landing", 1, 9);
  if (site && s.portfolio) preset("web-design-landing", 2, 10);
  add("landing page design", s.landing, 10);
  add("ecommerce website", s.store || (s.site && s.shop), 10);
  add("web design", site, 7);
  if (site) {
    add("fashion website", apparel, 8);
    add("real estate website", s.estate, 8);
    add("education website", s.education, 8);
    add("restaurant website", s.restaurant, 8);
    add("cafe website", s.cafe, 9);
    add("portfolio website", s.portfolio, 9);
    add("saas website", s.saas, 9);
    add("web animation", s.animation);
  }
  if (photos && s.portfolio) add("photography portfolio", photos, 8);
  add("responsive website", s.responsive);
  if (!s.listing) add("product page", s.product, 7);
  add("checkout design", s.checkout, 7);
  if ((site || app) && (s.cafe || s.restaurant)) add("online ordering", s.pickup, 8);

  add("streetwear", s.streetwear, 9);
  add("fashion brand", s.apparelBrand, 8);
  add("lookbook", s.lookbook, 8);
  add("merchandise design", s.merch, 7);
  if (s.print || s.merch) add("t shirt design", s.tshirt, 7);
  if (photos) add("fashion photography", apparel, 8);
  if (s.cafe && brand) preset("branding-identity", 2, 11);
  else if (brand || s.guide) preset("branding-identity", 0, 9);
  if (s.logo || s.wordmark) preset("branding-identity", 1, 7);
  if (brand) {
    add("fashion branding", apparel, 10);
    add("real estate branding", s.estate, 10);
    add("cafe branding", s.cafe, 10);
    add("restaurant branding", s.restaurant, 10);
  }
  add("visual identity", s.identity, 9);
  add("branding", brand, 8);
  if (s.cafe && s.logo && !brand) add("cafe logo", s.logo, 9);
  add("logo design", s.logo, 8);
  add("wordmark logo", s.wordmark, 8);
  add("brand guidelines", s.guide, 8);
  add("brand strategy", s.strategy);
  add("stationery design", s.stationery);
  if (s.cafe || s.restaurant || brand || (!ui && !site)) add("menu design", s.menu);
  add("signage design", s.sign);
  add("map design", s.map, 9);
  add("wayfinding", s.wayfinding, 9);
  add("login screen", s.login, 9);
  add("product card design", s.listing, 9);
  add("catalog design", s.catalogue, 9);
  add("interior visualization", s.archviz, 9);
  if (pack) {
    if (s.coffee) preset("packaging-label", 1, 10);
    else if (s.cosmetic) preset("packaging-label", 2, 10);
    else preset("packaging-label", 0, s.pack ? 9 : 6);
    add("coffee packaging", s.coffee, 10);
    add("cosmetics packaging", s.cosmetic, 10);
    add("sustainable packaging", s.eco, 8);
  }
  add("packaging design", s.pack, 8);
  add("label design", s.label, 7);
  add("box design", s.box, 7);
  add("bottle design", s.bottle, 7);

  const three = s.three || s.blender || s.cinema || s.max;
  if (s.render) preset("3d-motion-graphics", 0, 10);
  if (s.motion || (three && s.animation)) preset("3d-motion-graphics", 1, 9);
  if (three && s.abstract) preset("3d-motion-graphics", 2, 10);
  add("product visualization", s.render, 9);
  if (three) {
    if (s.render) add("product render 3d", s.render, 10);
    else if (s.rendered) add("3d rendering", s.rendered, 9);
    add("abstract 3d", s.abstract, 9);
    add("glass material", s.glass);
    add("studio lighting", s.studio);
    add("3d art design", s.three, 6);
  }
  add("motion graphics", s.motion, 8);
  if (s.motion || s.animation) add("loop animation", s.loop, 7);
  if (s.animation) {
    if (!site || three || s.two) add(three ? "3d animation" : s.two ? "2d animation" : "animation", s.animation, 9);
    add("character animation", s.character, 8);
  } else add("character design", s.character, 7);
  if (s.illustration) {
    add("vector illustration", s.vector, 9);
    add("editorial illustration", s.editorial, 9);
    add("illustration", s.illustration, 8);
  } else add("editorial design", s.editorial, 7);
  add("mascot design", s.mascot, 8);
  add("book cover design", s.book, 9);
  add("book design", s.bookDesign, 9);
  add("album cover design", s.album, 9);
  add("watercolor", s.watercolor, 6);
  add("poster design", s.poster, 8);
  add("banner ads", s.bannerAd, 9);
  add("banner design", s.banner, 8);
  add("print design", s.print);
  add("typography design", s.type);
  add("lettering", s.lettering);
  add("game design", s.game, 7);
  add("infographic design", s.infographic, 7);
  add("pastel colors", s.pastel);
  add("geometric shapes", s.geometric);
  add(site ? "minimalist web" : s.logo ? "minimal logo" : "minimalism", s.minimal);
  add("product photography", s.productPhotos, 9);
  add("photography", photos, 8);
  add("interior design", s.interior, 8);
  add("architecture", s.architecture, 8);
  add("social media design", s.social, 8);
  add("presentation design", s.presentation, 8);

  add("sketch app", s.sketchapp, 2);
  add("figma design", s.figma, 2);
  add("blender 3d", s.blender, 2);
  add("cinema 4d", s.cinema, 2);
  add("octane render", s.octane, 2);
  add("adobe illustrator", s.illustrator, 2);
  add("adobe photoshop", s.photoshop, 2);
  add("after effects", s.afterEffects, 2);
  add("3ds max", s.max, 2);
  add("tilda", s.tilda, 2);
  add("webflow", s.webflow, 2);

  const tags = [...options].sort((a, b) => b[1].score - a[1].score)
    .slice(0, 16).map(([tag, { evidence }]) => ({ tag, evidence }));
  const best = presets.sort((a, b) => b.score - a.score)[0];
  return best ? { tags, niche: best.niche, type: best.type } : { tags };
}
