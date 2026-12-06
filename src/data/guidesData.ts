export interface GuideArticle {
  slug: string;
  category: "tags" | "promotion" | "algorithms" | "mistakes" | "sales";
  readTime: string;
  readTimeEn: string;
  publishedAt: string;
  updatedAt: string;
  author: {
    name: string;
    nameEn: string;
    role: string;
    roleEn: string;
    avatar: string;
  };
  keywords: string[];
  keywordsEn: string[];

  // RU
  title: string;
  subtitle: string;
  excerpt: string;
  categoryLabel: string;
  tableOfContents: { id: string; title: string }[];
  contentHtml: string;

  // EN
  titleEn: string;
  subtitleEn: string;
  excerptEn: string;
  categoryLabelEn: string;
  tableOfContentsEn: { id: string; title: string }[];
  contentHtmlEn: string;
}

export const GUIDES_ARTICLES: GuideArticle[] = [
  {
    slug: "kak-pravilno-podbirat-tegi-na-behance",
    category: "tags",
    readTime: "7 мин",
    readTimeEn: "7 min",
    publishedAt: "2026-08-20",
    updatedAt: "2026-12-06",
    author: {
      name: "Влад Харин",
      nameEn: "Vlad Kharin",
      role: "Founder BeRanked & Lead Product Designer",
      roleEn: "Founder BeRanked & Lead Product Designer",
      avatar: "👨‍💻",
    },
    keywords: [
      "теги для behance",
      "как подобрать теги на беханс",
      "генератор тегов behance",
      "лучшие теги для behance",
      "behance tags",
      "поиск behance",
    ],
    keywordsEn: [
      "behance tags",
      "best tags for behance",
      "behance tag generator",
      "behance seo",
      "how to choose behance tags",
      "behance search optimization",
    ],
    // RU
    title: "Теги для Behance: как подобрать ключевые слова для проекта",
    subtitle: "Примеры для брендинга, UI/UX и 3D, проверка релевантности и понятный план измерения результата",
    excerpt: "Как выбрать до 10 тегов Behance, проверить запросы и сравнить позиции проекта. Примеры наборов и ответы на вопросы без обещаний гарантированного ТОП-10.",
    categoryLabel: "Теги и ключевые слова",
    tableOfContents: [
      { id: "intro", title: "Что поиск Behance учитывает" },
      { id: "rule-of-10", title: "Как выбрать до 10 тегов" },
      { id: "strategy-pyramid", title: "Примеры тегов по направлениям" },
      { id: "format-rules", title: "Язык и формат тегов" },
      { id: "checklist", title: "Как проверить результат" },
      { id: "questions", title: "Частые вопросы" },
      { id: "sources", title: "Официальные источники" },
    ],
    contentHtml: `
      <h2 id="intro">Что поиск Behance учитывает</h2>
      <p>Теги помогают описать проект короткими поисковыми фразами. По справке Behance поиск сопоставляет запрос с названием проекта, Project Tags и Creative Fields. Поэтому начните с точного названия и подходящего творческого направления, затем заполните теги.</p>
      <p>Удачные ключевые слова не гарантируют просмотры или заказы. Позиция зависит также от запроса, сортировки и реакции аудитории. Отсутствие проекта в первых результатах по слову <code>design</code> ещё не означает, что он нигде не находится.</p>
      <h2 id="rule-of-10">Как выбрать до 10 тегов для проекта</h2>
      <p>Behance позволяет добавить до 10 Project Tags. Это верхняя граница, а не требование заполнить все места любыми словами. Используйте только понятия, которые действительно относятся к показанной работе.</p>
      <ol>
        <li><strong>Назовите результат:</strong> логотип, дизайн упаковки, мобильное приложение или 3D-анимация.</li>
        <li><strong>Уточните контекст:</strong> отрасль, аудиторию или тип продукта — например, cosmetics packaging или banking app.</li>
        <li><strong>Добавьте технику или инструмент,</strong> если они важны для проекта и реально использованы.</li>
        <li><strong>Проверьте фразы в поиске Behance:</strong> похожи ли первые проекты на вашу работу? Нерелевантная выдача — повод выбрать более точный вариант.</li>
        <li><strong>Уберите повторы и случайные трендовые слова.</strong> Универсальной пропорции широких и нишевых тегов нет.</li>
      </ol>
      <h2 id="strategy-pyramid">Примеры тегов по направлениям</h2>
      <p>Эти наборы — отправная точка для подбора, а не список популярных запросов или гарантия трафика. Оставляйте только те фразы, которые подходят вашему кейсу.</p>
      <table><thead><tr><th>Проект</th><th>Возможные теги</th><th>Что проверить</th></tr></thead><tbody>
        <tr><td>Айдентика кофейни</td><td>branding, brand identity, logo design, coffee branding, packaging design</td><td>Есть ли в кейсе упаковка и вся система айдентики, а не только логотип?</td></tr>
        <tr><td>Банковское приложение</td><td>ui ux, mobile app, banking app, fintech, interface design</td><td>Описывает ли слово fintech продукт и показаны ли мобильные сценарии?</td></tr>
        <tr><td>Предметный 3D-ролик</td><td>3d animation, product visualization, motion design, cosmetics, blender</td><td>Использован ли Blender? Относится ли продукт к косметике?</td></tr>
      </tbody></table>
      <p>Для расширения списка посмотрите <a href="/tags">каталог тегов по направлениям</a>. Сверяйте каждое слово с содержанием проекта; копирование тегов чужого кейса целиком не заменяет эту проверку.</p>
      <h2 id="format-rules">Язык и формат тегов</h2>
      <p>Выбирайте формулировки, которыми пользуется нужная аудитория. Для международного портфолио начните с привычных английских терминов, для локальной задачи проверьте и запросы на языке заказчика. Оснований обещать, что все клиенты ищут только на английском, нет.</p>
      <p>Фраза <code>brand identity</code> обычно понятнее случайного слитного написания. Вводите её в поле Project Tags отдельным тегом и проверяйте результат в интерфейсе. Не заменяйте поле тегов перечнем хештегов в тексте кейса.</p>
      <h2 id="checklist">Как проверить результат после публикации</h2>
      <ol>
        <li>Запишите выбранные фразы и дату публикации или изменения.</li>
        <li>Для сравнения используйте одинаковый запрос, сортировку и фильтры. Разные условия поиска могут давать разные результаты.</li>
        <li>Сохраните исходные позиции. В BeRanked добавьте ссылку опубликованного проекта и дождитесь завершения первой проверки.</li>
        <li>Меняйте небольшую группу тегов и сравнивайте несколько проверок. Разовое изменение позиции не доказывает влияние конкретного тега.</li>
        <li>Оценивайте позиции вместе с просмотрами и обращениями: высокий ранг по редкому запросу сам по себе не подтверждает спрос.</li>
      </ol>
      <p>В отчёте BeRanked знак <code>&gt;100</code> означает, что проект не найден среди первых 100 результатов конкретной проверки. Ошибка сканирования показывается отдельно. Проверка не измеряет частотность запроса и не меняет теги на Behance автоматически.</p>
      <h2 id="questions">Частые вопросы</h2>
      <h3>Можно ли получить лучшие теги через генератор?</h3><p>Генератор может дать идеи, но не знает содержание и аудиторию каждого проекта. Проверяйте релевантность вручную. BeRanked отслеживает позиции и помогает сравнивать выбранные слова; он не гарантирует попадание в ТОП.</p>
      <h3>Нужно ли менять теги каждый день?</h3><p>Универсального интервала нет. Сначала соберите несколько сопоставимых измерений. Частая замена всех тегов затрудняет оценку результата.</p>
      <h3>Почему новый проект не находится?</h3><p>Проверьте публичность проекта, название, теги и фильтры поиска. Если работа недавно опубликована, повторите поиск позднее. Отдельно прочитайте <a href="/guides/kak-vyvesti-kejs-v-top-poiska-behance">гайд о продвижении кейса</a> и <a href="/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty">чек-лист оформления</a>.</p>
      <h2 id="sources">Официальные источники</h2>
      <ul><li><a href="https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags" target="_blank" rel="noopener noreferrer">Behance: Project Tags и лимит тегов</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204483624-FAQ-I-published-my-project-but-I-can-t-find-my-project-in-Search-Why-not" target="_blank" rel="noopener noreferrer">Behance: почему опубликованный проект может не находиться в поиске</a></li></ul>
    `,

    // EN
    titleEn: "Behance Tags: How to Choose Keywords for Your Project",
    subtitleEn: "Examples for branding, UI/UX and 3D, relevance checks and a practical measurement workflow",
    excerptEn: "Choose up to 10 relevant Behance project tags, compare search results and track changes. Includes example sets without guaranteed ranking claims.",
    categoryLabelEn: "Tags & Keywords",
    tableOfContentsEn: [
      { id: "intro", title: "What Behance search considers" },
      { id: "rule-of-10", title: "Choosing up to 10 tags" },
      { id: "strategy-pyramid", title: "Example tag sets by discipline" },
      { id: "format-rules", title: "Language and formatting" },
      { id: "checklist", title: "Measuring the outcome" },
      { id: "questions", title: "Common questions" },
      { id: "sources", title: "Official sources" },
    ],
    contentHtmlEn: `
      <h2 id="intro">What Behance search considers</h2>
      <p>Project tags describe your work with short search phrases. Behance documents matching against project titles, Project Tags and Creative Fields. Start with a clear title and appropriate creative field, then choose tags that accurately describe the work.</p>
      <p>Keywords do not guarantee views or enquiries. Search terms, sorting and audience engagement also affect the result. Missing from a broad query such as design does not mean a project is absent from every search.</p>
      <h2 id="rule-of-10">Choosing up to 10 tags</h2>
      <p>You can add up to 10 Project Tags. This is a maximum, not a reason to fill every slot with unrelated words. Describe the deliverable, its industry and any relevant technique or tool.</p>
      <ol><li>Name the actual output: logo, packaging, mobile application or 3D animation.</li><li>Specify its context, such as cosmetics packaging or banking app.</li><li>Add tools only when they were used and help describe the work.</li><li>Search each candidate phrase on Behance. Do the results resemble your project?</li><li>Remove duplicates and unrelated trends. There is no universal broad-to-niche ratio.</li></ol>
      <h2 id="strategy-pyramid">Example tag sets by discipline</h2>
      <p>These are ideas, not measured popular queries or guaranteed traffic sources. Keep only the relevant phrases.</p>
      <table><thead><tr><th>Project</th><th>Possible tags</th><th>Check</th></tr></thead><tbody><tr><td>Coffee shop identity</td><td>branding, brand identity, logo design, coffee branding, packaging design</td><td>Does the project actually include packaging and a wider identity?</td></tr><tr><td>Banking application</td><td>ui ux, mobile app, banking app, fintech, interface design</td><td>Are mobile banking workflows shown?</td></tr><tr><td>Product animation</td><td>3d animation, product visualization, motion design, cosmetics, blender</td><td>Was Blender used, and is the product a cosmetic?</td></tr></tbody></table>
      <p>Use the <a href="/tags">tag catalogue by discipline</a> for more ideas. Copying another project's full tag list does not replace checking relevance.</p>
      <h2 id="format-rules">Language and formatting</h2>
      <p>Use the language of your intended audience. Familiar English terms can be a starting point for an international portfolio; test local-language queries when targeting local clients. There is no basis for claiming that every client searches only in English.</p>
      <p>Readable phrases such as brand identity are clearer than arbitrary concatenations. Enter each phrase as a separate Project Tag and check it in the editor. Hashtags inside the case study text are not a substitute for this field.</p>
      <h2 id="checklist">Measuring the outcome</h2>
      <ol><li>Record your phrases and the publication or edit date.</li><li>Compare the same query, sorting and filters.</li><li>Save a baseline. Add the published project URL to BeRanked and wait for its first scan.</li><li>Change a small group of tags and compare several measurements. A single ranking movement cannot establish causation.</li><li>Consider views and enquiries too. A high rank on a rarely used query does not prove demand.</li></ol>
      <p>In BeRanked, &gt;100 means the project was absent from the first 100 results of that particular check. Scan failures are labelled separately. Rank checks do not measure keyword search volume or automatically edit your Behance tags.</p>
      <h2 id="questions">Common questions</h2>
      <h3>Can a generator find the best tags?</h3><p>It can suggest ideas, but you still need to check relevance. BeRanked tracks positions for chosen phrases and does not guarantee a top ranking.</p>
      <h3>Should I change tags daily?</h3><p>There is no universal interval. Collect several comparable checks first; frequent wholesale changes make outcomes harder to interpret.</p>
      <h3>Why is a new project missing?</h3><p>Check visibility, title, tags and search filters, and retry later if it was just published. Read the <a href="/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty">case study presentation checklist</a> for the next step.</p>
      <h2 id="sources">Official sources</h2>
      <ul><li><a href="https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags" target="_blank" rel="noopener noreferrer">Behance: Project Tags and their limit</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204483624-FAQ-I-published-my-project-but-I-can-t-find-my-project-in-Search-Why-not" target="_blank" rel="noopener noreferrer">Behance: finding a published project in search</a></li></ul>
    `,
  },
  {
    slug: "kak-vyvesti-kejs-v-top-poiska-behance",
    category: "promotion",
    readTime: "3 мин",
    readTimeEn: "2 min",
    publishedAt: "2026-08-22",
    updatedAt: "2026-12-06",
    author: {
      name: "Влад Харин",
      nameEn: "Vlad Kharin",
      role: "Founder BeRanked & Lead Product Designer",
      roleEn: "Founder BeRanked & Lead Product Designer",
      avatar: "👨‍💻",
    },
    keywords: [
      "продвижение на behance",
      "как раскрутить кейс на бехансе",
      "как набрать просмотры на behance",
      "вывести кейс в топ behance",
      "раскрутка behance 2026",
    ],
    keywordsEn: [
      "behance promotion",
      "how to rank behance project",
      "get views on behance",
      "behance top search",
      "behance case study promotion",
    ],
    // RU
    title: "Продвижение проекта на Behance: план публикации и проверки результата",
    subtitle: "Как подготовить кейс, поделиться им без спама и оценить видимость в поиске",
    excerpt: "Практический план продвижения на Behance: подготовка проекта, обложка, публикация, первые переходы и сравнение позиций без обещаний ТОП-10.",
    categoryLabel: "Продвижение кейсов",
    tableOfContents: [
      {"id": "golden-hours", "title": "Подготовка вместо «золотых 48 часов»"},
      {"id": "cover-impact", "title": "Что проверить в обложке"},
      {"id": "timing", "title": "Когда публиковать проект"},
      {"id": "external-traffic", "title": "Как поделиться работой без спама"},
      {"id": "tag-tuning", "title": "Как оценить изменения"},
      {"id": "sources", "title": "Официальные источники"},
    ],
    contentHtml: `
      <h2 id="golden-hours">Подготовка вместо «золотых 48 часов»</h2>
      <p>Продвижение начинается с понятного проекта: что вы сделали, для кого и какие решения приняли. Подготовьте название, обложку, описание своей роли и теги по содержанию. Оформление можно сверить с <a href="/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty">чек-листом кейса</a>.</p>
      <p>В использованных официальных материалах Behance нет подтверждения обязательного «инкубатора новинок» на 48 часов или показателя Velocity Score. Планируйте работу с проектом и после публикации, а не только в первый день.</p>
      <h2 id="cover-impact">Что проверить в обложке</h2>
      <p>Посмотрите на обложку в размере карточки: понятен ли тип работы, читается ли название, не теряется ли главный объект? Сравните несколько вариантов с человеком, который не видел кейс. Это проверка понятности, а не доказательство влияния обложки на ранжирование.</p>
      <h2 id="timing">Когда публиковать проект</h2>
      <p>Выберите время, когда сможете проверить опубликованную страницу и ответить на вопросы. Универсального лучшего дня и часа для любой аудитории нет. Для собственной проверки записывайте время публикации и источник переходов у сопоставимых проектов; не делайте вывод по одной работе.</p>
      <h2 id="external-traffic">Как поделиться работой без спама</h2>
      <ol><li>Опубликуйте короткий разбор одной задачи в своём профессиональном канале и дайте ссылку на полный кейс.</li><li>В тематическом сообществе сначала прочитайте правила. Покажите полезный фрагмент и задайте конкретный вопрос о работе, если такой формат разрешён.</li><li>Отправляйте ссылку лично тем, с кем уже обсуждали проект или кому обещали показать результат.</li><li>Отвечайте по существу. Не покупайте реакции и не рассылайте одинаковые просьбы о лайках незнакомым людям.</li></ol>
      <p>Переход из сообщества не равен обращению клиента. Отмечайте отдельно просмотры, обсуждения и реальные запросы на работу.</p>
      <h2 id="tag-tuning">Как оценить изменения</h2>
      <p>Сохраните исходные теги и условия поиска. Например, для проекта банковского приложения сравнивайте одну и ту же фразу <code>banking app</code> при одинаковой сортировке и фильтрах.</p>
      <ol><li>Добавьте опубликованный проект в BeRanked и дождитесь завершённой проверки.</li><li>Соберите несколько измерений до изменения тегов.</li><li>Исправляйте слова, которые не описывают работу. Позиция 84 сама по себе не означает, что тег бесполезен.</li><li>Запишите изменение и сравните последующие проверки вместе с просмотрами и обращениями.</li></ol>
      <p><code>&gt;100</code> в BeRanked означает отсутствие проекта в проверенных первых 100 результатах; ошибка проверки отображается отдельно. Сервис не определяет спрос на запрос. Если проект совсем не находится, начните с <a href="/guides/5-oshibok-v-tegakh-iz-za-kotorykh-kejs-ne-vidyat">диагностики видимости и тегов</a>.</p><h2 id="sources">Официальные источники</h2><ul><li><a href="https://help.behance.net/hc/en-us/articles/204483864-Guide-Search-Filter-Creative-Work" target="_blank" rel="noopener noreferrer">Behance: поиск, фильтры и сортировки</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204484044-Guide-Discover-Creative-Work-on-Behance" target="_blank" rel="noopener noreferrer">Behance: способы находить проекты</a></li></ul>
    `,

    // EN
    titleEn: "Promoting a Behance Project: Publishing and Measuring Results",
    subtitleEn: "Prepare a case study, share it without spam and compare its search visibility",
    excerptEn: "A practical Behance promotion workflow: project preparation, cover checks, sharing and consistent ranking measurements without guaranteed top positions.",
    categoryLabelEn: "Case Promotion",
    tableOfContentsEn: [
      {"id": "golden-hours", "title": "Prepare beyond the first two days"},
      {"id": "cover-impact", "title": "Check the project cover"},
      {"id": "timing", "title": "Choose a publishing time"},
      {"id": "external-traffic", "title": "Share without spam"},
      {"id": "tag-tuning", "title": "Evaluate changes"},
      {"id": "sources", "title": "Official sources"},
    ],
    contentHtmlEn: `
      <h2 id="golden-hours">Prepare beyond the first two days</h2><p>Explain the work, your role and the decisions you made. Prepare a descriptive title, cover and relevant tags. Use the <a href="/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty">case study checklist</a> before publishing.</p>
      <p>The official materials consulted do not establish a mandatory 48-hour incubation period or a metric called Velocity Score. Plan to maintain your project beyond its first day.</p>
      <h2 id="cover-impact">Check the project cover</h2><p>View it at card size. Can someone unfamiliar with the project recognise the work and read its title? Compare alternatives for clarity. This does not establish a cover's effect on search ranking.</p>
      <h2 id="timing">Choose a publishing time</h2><p>Publish when you can check the page and answer questions. There is no universal best weekday or hour for every audience. Record timing and referral sources across comparable projects before drawing conclusions.</p>
      <h2 id="external-traffic">Share without spam</h2><ol><li>Share one useful design decision with your professional audience and link to the full case study.</li><li>Check community rules before posting. Include context and ask a specific question when feedback posts are allowed.</li><li>Send the link to people who requested it or discussed the project with you.</li><li>Reply thoughtfully. Avoid purchased engagement and unsolicited requests for likes.</li></ol><p>Record project visits, useful discussions and client enquiries separately.</p>
      <h2 id="tag-tuning">Evaluate changes</h2><p>Save your initial tags, query, sort and filters. For a banking application, compare the same banking app query under the same conditions.</p>
      <ol><li>Add the published project to BeRanked and wait for a completed scan.</li><li>Collect several baseline measurements.</li><li>Replace irrelevant wording. A position of 84 alone does not make a tag useless.</li><li>Log the edit and compare later positions alongside views and enquiries.</li></ol><p>BeRanked's <code>&gt;100</code> means the project was absent from the first 100 checked results. Scan errors are shown separately. It does not measure query demand. For a missing project, use the <a href="/guides/5-oshibok-v-tegakh-iz-za-kotorykh-kejs-ne-vidyat">visibility checklist</a>.</p><h2 id="sources">Official sources</h2><ul><li><a href="https://help.behance.net/hc/en-us/articles/204483864-Guide-Search-Filter-Creative-Work" target="_blank" rel="noopener noreferrer">Behance: searching and filtering</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204484044-Guide-Discover-Creative-Work-on-Behance" target="_blank" rel="noopener noreferrer">Behance: discovering projects</a></li></ul>
    `,
  },
  {
    slug: "5-oshibok-v-tegakh-iz-za-kotorykh-kejs-ne-vidyat",
    category: "mistakes",
    readTime: "3 мин",
    readTimeEn: "2 min",
    publishedAt: "2026-08-24",
    updatedAt: "2026-12-06",
    author: {
      name: "Влад Харин",
      nameEn: "Vlad Kharin",
      role: "Founder BeRanked & Lead Product Designer",
      roleEn: "Founder BeRanked & Lead Product Designer",
      avatar: "👨‍💻",
    },
    keywords: [
      "почему нет просмотров на behance",
      "ошибки в тегах behance",
      "почему кейс не находит в поиске",
      "behance seo ошибки",
    ],
    keywordsEn: [
      "why no views on behance",
      "behance tag mistakes",
      "behance project not ranking",
      "behance seo errors",
    ],
    // RU
    title: "Проект не виден на Behance: пять ошибок в тегах и проверке поиска",
    subtitle: "Проверьте доступность проекта, релевантность слов и условия поиска перед заменой тегов",
    excerpt: "Почему проект Behance может не находиться: как проверить публичность, убрать нерелевантные теги и сравнивать результаты без выдуманных процентов потерь.",
    categoryLabel: "Ошибки и антипаттерны",
    tableOfContents: [
      {"id": "visibility", "title": "Сначала проверьте доступность"},
      {"id": "error-1", "title": "1. Только слишком общие слова"},
      {"id": "error-2", "title": "2. Язык без учёта аудитории"},
      {"id": "error-3", "title": "3. Нерелевантные теги"},
      {"id": "error-4", "title": "4. Опечатки и устаревшие формулировки"},
      {"id": "error-5", "title": "5. Несопоставимые проверки"},
      {"id": "sources", "title": "Официальные источники"},
    ],
    contentHtml: `
      <h2 id="visibility">Сначала проверьте доступность</h2><p>Откройте ссылку на опубликованный кейс без входа в Behance. Убедитесь, что это нужная работа, а не черновик или страница с ограниченным доступом. Если кейс недоступен другим людям, замена тегов не решит эту проблему: проверьте настройки видимости и сообщения платформы.</p>
      <p>Затем найдите точное название, выберите Most Recent и уберите лишние фильтры. Такой порядок проверки описан в справке Behance. Для недавно опубликованного или изменённого проекта повторите поиск позднее.</p>
      <h2 id="error-1">1. Только слишком общие слова</h2><p>Набор <code>design, art, creative</code> мало объясняет содержание банковского приложения. Проверьте более конкретные варианты: <code>mobile app</code>, <code>banking app</code>, <code>interface design</code>. Широкое слово не запрещено; проблема в том, что весь набор может оказаться слишком неопределённым.</p>
      <h2 id="error-2">2. Язык без учёта аудитории</h2><p>Русскоязычный тег сам по себе не является ошибкой. Выбирайте язык, на котором нужная аудитория описывает задачу, и проверяйте реальные результаты поиска. Не заполняйте набор случайным транслитом или дублями ради количества.</p>
      <h2 id="error-3">3. Нерелевантные теги</h2><p>Не добавляйте <code>crypto</code> к проекту обычной мебели только из-за моды на слово. У каждого тега должна быть связь с показанной работой. Удаление нерелевантного слова делает описание точнее; конкретный рост просмотров после этого обещать нельзя.</p>
      <h2 id="error-4">4. Опечатки и устаревшие формулировки</h2><p>Проверьте написание фраз, название продукта и использованные инструменты. После изменения содержания кейса обновите его описание и теги там, где они перестали соответствовать работе. Постоянная замена нескольких слов по расписанию не является гарантией возврата трафика.</p>
      <h2 id="error-5">5. Несопоставимые проверки</h2><p>Разные запросы, сортировки и фильтры — разные условия измерения. Сохраните их и дату проверки. Отсутствие проекта в первых 100 результатах одного запроса не доказывает, что его нет в поиске вообще.</p>
      <p>В BeRanked дождитесь завершения сканирования и отличайте ошибку проверки от <code>&gt;100</code>. Ведите журнал изменений, а просмотры и обращения оценивайте отдельно. Платный трекер не является обязательным условием обнаружения проекта: исходную проверку можно провести вручную.</p>
      <p>Дальше используйте <a href="/guides/kak-pravilno-podbirat-tegi-na-behance">гайд по выбору тегов</a> и <a href="/guides/kak-vyvesti-kejs-v-top-poiska-behance">план продвижения</a>.</p><h2 id="sources">Официальные источники</h2><ul><li><a href="https://help.behance.net/hc/en-us/articles/204483624-FAQ-I-published-my-project-but-I-can-t-find-my-project-in-Search-Why-not" target="_blank" rel="noopener noreferrer">Behance: почему проект не находится</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags" target="_blank" rel="noopener noreferrer">Behance: добавление тегов</a></li></ul>
    `,

    // EN
    titleEn: "Project Missing on Behance: Five Tag and Search-Checking Mistakes",
    subtitleEn: "Check public access, wording and search conditions before replacing your tags",
    excerptEn: "Troubleshoot a missing Behance project, review tag relevance and compare searches without unsupported claims about lost views.",
    categoryLabelEn: "Common Mistakes",
    tableOfContentsEn: [
      {"id": "visibility", "title": "Check access first"},
      {"id": "error-1", "title": "1. Only broad words"},
      {"id": "error-2", "title": "2. Ignoring audience language"},
      {"id": "error-3", "title": "3. Irrelevant tags"},
      {"id": "error-4", "title": "4. Typos and outdated wording"},
      {"id": "error-5", "title": "5. Inconsistent measurements"},
      {"id": "sources", "title": "Official sources"},
    ],
    contentHtmlEn: `
      <h2 id="visibility">Check access first</h2><p>Open the published URL while signed out. Confirm that it shows the intended work and is accessible to other people. Review visibility settings and platform messages before changing tags.</p>
      <p>Behance's suggested check is an exact-title search with Most Recent selected and unnecessary filters removed. Retry later for a newly published or edited project.</p>
      <h2 id="error-1">1. Only broad words</h2><p>The set design, art, creative says little about a banking application. Consider relevant phrases such as mobile app, banking app and interface design. Broad words are not forbidden; an entirely vague set provides little context.</p>
      <h2 id="error-2">2. Ignoring audience language</h2><p>A non-English tag is not automatically wrong. Use language your audience uses and inspect actual search results. Avoid arbitrary transliteration and duplicates added only to fill slots.</p>
      <h2 id="error-3">3. Irrelevant tags</h2><p>Do not add crypto to an unrelated furniture project because the word seems fashionable. Each phrase should describe the work. More accurate wording does not guarantee a particular increase in views.</p>
      <h2 id="error-4">4. Typos and outdated wording</h2><p>Review spelling, product names and tools. Update wording when the work changes. Replacing a few tags on a schedule does not guarantee that traffic will return.</p>
      <h2 id="error-5">5. Inconsistent measurements</h2><p>Save the query, sorting, filters and date. Being absent from one query's top 100 does not prove a project is absent from search entirely. In BeRanked, wait for a completed scan and distinguish failures from <code>&gt;100</code>. Track views and enquiries separately. A paid tracker is optional; the initial check can be manual.</p>
      <p>Continue with the <a href="/guides/kak-pravilno-podbirat-tegi-na-behance">tag selection guide</a> and <a href="/guides/kak-vyvesti-kejs-v-top-poiska-behance">promotion workflow</a>.</p><h2 id="sources">Official sources</h2><ul><li><a href="https://help.behance.net/hc/en-us/articles/204483624-FAQ-I-published-my-project-but-I-can-t-find-my-project-in-Search-Why-not" target="_blank" rel="noopener noreferrer">Behance: missing projects</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags" target="_blank" rel="noopener noreferrer">Behance: editing project tags</a></li></ul>
    `,
  },
  {
    slug: "algoritmy-poiska-i-rekomendatsij-behance",
    category: "algorithms",
    readTime: "3 мин",
    readTimeEn: "2 min",
    publishedAt: "2026-08-25",
    updatedAt: "2026-12-06",
    author: {
      name: "Влад Харин",
      nameEn: "Vlad Kharin",
      role: "Founder BeRanked & Lead Product Designer",
      roleEn: "Founder BeRanked & Lead Product Designer",
      avatar: "👨‍💻",
    },
    keywords: [
      "алгоритмы behance",
      "как работает поиск behance",
      "кураторские галереи behance",
      "как получить ленточку behance",
    ],
    keywordsEn: [
      "behance algorithms",
      "how behance search works",
      "behance curated galleries",
      "get featured on behance",
    ],
    // RU
    title: "Поиск и рекомендации Behance: что известно о ранжировании и кураторах",
    subtitle: "Подтверждённые механики, различия выдачи и ленты, подготовка проекта к кураторскому просмотру",
    excerpt: "Чем поиск Behance отличается от персональной ленты и кураторских галерей. Что описано в официальной справке и как проверять видимость проекта.",
    categoryLabel: "Алгоритмы платформы",
    tableOfContents: [
      {"id": "search-vs-feed", "title": "Поиск, лента и галереи"},
      {"id": "ranking-factors", "title": "Что подтверждено о ранжировании"},
      {"id": "curated-galleries", "title": "Как устроен кураторский отбор"},
      {"id": "measurement", "title": "Как проверять гипотезы"},
      {"id": "sources", "title": "Официальные источники"},
    ],
    contentHtml: `
      <h2 id="search-vs-feed">Поиск, лента и галереи</h2><p>Поиск отвечает на запрос и выбранные фильтры. Персональная лента For You предлагает работы с учётом подписок и рекомендаций. Кураторские галереи показывают отобранные командой Behance проекты. Место в одном из этих разделов не является позицией в другом.</p>
      <p>Разделяйте цели: найти похожие работы, увеличить видимость проекта или получить обращение клиента. Просмотр кейса и заказ — разные события; постоянный поток клиентов из любого раздела обещать нельзя.</p>
      <h2 id="ranking-factors">Что подтверждено о ранжировании</h2><p>В справке Behance для Recommended с поисковым запросом названы релевантность названия и тегов, недавние реакции сообщества и свежесть. Текст внутри проекта не используется для поиска. Полная формула и веса сигналов не раскрываются.</p>
      <p>Это не подтверждает универсальный норматив «8–15% лайков», обязательный Velocity Score или автоматическое повышение позиции за сохранение в Moodboard. Не используйте такие утверждения как инструкцию по гарантированному росту.</p>
      <h2 id="curated-galleries">Как устроен кураторский отбор и можно ли получить ленточку</h2><p>По справке Behance проекты выбирают кураторы; отдельной подачи заявки на отбор нет. Значок featured отмечает такой выбор, а не определённую позицию по каждому тегу.</p>
      <p>Подготовьте работу так, чтобы её было удобно оценить:</p>
      <ol><li>Покажите собственную идею, процесс и качество исполнения, укажите роль соавторов.</li><li>Выберите название и творческое направление, соответствующие содержанию.</li><li>Проверьте публичный доступ, читаемость изображений и рабочие ссылки.</li><li>Изучите несколько отобранных проектов своего направления как примеры подачи, сохраняя собственную структуру и решения.</li></ol><p>Этот список помогает подготовить презентацию; решение остаётся за кураторами. Покупка реакций или использование сервиса мониторинга не даёт обещания ленточки. Подробнее об оформлении — в <a href="/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty">гайде по кейсам</a>.</p>
      <h2 id="measurement">Как проверять гипотезы</h2><p>Перед сравнением запишите запрос, сортировку, фильтры и время. Измените один понятный элемент и соберите несколько последующих измерений. Отмечайте публикации и внешние переходы: одновременные изменения затрудняют объяснение результата.</p>
      <p>BeRanked показывает позицию в пределах проверяемых первых 100 результатов, а не внутреннюю оценку алгоритма. Колебание позиции не доказывает наличие скрытого штрафа. При отсутствии проекта начните с <a href="/guides/5-oshibok-v-tegakh-iz-za-kotorykh-kejs-ne-vidyat">диагностики поиска</a>.</p><h2 id="sources">Официальные источники</h2><ul><li><a href="https://help.behance.net/hc/en-us/articles/204483624-FAQ-I-published-my-project-but-I-can-t-find-my-project-in-Search-Why-not" target="_blank" rel="noopener noreferrer">Behance: устройство поиска</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204483974-Guide-Featured-Projects" target="_blank" rel="noopener noreferrer">Behance: кураторский отбор</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204484044-Guide-Discover-Creative-Work-on-Behance" target="_blank" rel="noopener noreferrer">Behance: лента и галереи</a></li></ul>
    `,

    // EN
    titleEn: "Behance Search and Recommendations: Ranking and Curation Explained",
    subtitleEn: "Documented mechanisms, different discovery surfaces and preparation for curator review",
    excerptEn: "Understand Behance search, the personalised feed and curated galleries, with official sources and a practical way to check visibility.",
    categoryLabelEn: "Platform Algorithms",
    tableOfContentsEn: [
      {"id": "search-vs-feed", "title": "Search, feed and galleries"},
      {"id": "ranking-factors", "title": "Documented ranking information"},
      {"id": "curated-galleries", "title": "How curation works"},
      {"id": "measurement", "title": "Test hypotheses consistently"},
      {"id": "sources", "title": "Official sources"},
    ],
    contentHtmlEn: `
      <h2 id="search-vs-feed">Search, feed and galleries</h2><p>Search uses a query and filters. For You combines followed creators with recommendations. Curated galleries present work selected by Behance's team. Placement in one surface is not a ranking in another.</p>
      <p>Separate discovering similar work, increasing visibility and receiving a client enquiry. Project views do not guarantee commissions.</p>
      <h2 id="ranking-factors">Documented ranking information</h2><p>Behance describes relevance of titles and tags, recent community engagement and freshness for Recommended searches. Body text is not searched. The complete formula and signal weights are not public.</p>
      <p>That does not establish a required 8–15% appreciation ratio, a mandatory Velocity Score or an automatic ranking increase from Moodboard saves. Avoid treating those claims as a reliable growth formula.</p>
      <h2 id="curated-galleries">How curation works and how to prepare for a badge</h2><p>Behance curators select featured work; there is no separate submission process. A featured badge records that selection, not a particular position for every query.</p>
      <ol><li>Show original work, your process and execution; credit collaborators accurately.</li><li>Choose an appropriate title and creative field.</li><li>Check public access, image readability and links.</li><li>Study featured work in your discipline for presentation ideas without copying it.</li></ol><p>These are preparation steps, not a promise of selection. Purchased engagement or a monitoring service cannot guarantee a badge. See the <a href="/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty">presentation guide</a>.</p>
      <h2 id="measurement">Test hypotheses consistently</h2><p>Save your query, sort, filters and time. Change one identifiable element and collect several later measurements. Record other promotion activity that may affect the outcome.</p>
      <p>BeRanked measures positions within the first 100 checked results, not an internal algorithm score. Ranking movement alone does not prove a hidden penalty. For missing work, use the <a href="/guides/5-oshibok-v-tegakh-iz-za-kotorykh-kejs-ne-vidyat">search checklist</a>.</p><h2 id="sources">Official sources</h2><ul><li><a href="https://help.behance.net/hc/en-us/articles/204483624-FAQ-I-published-my-project-but-I-can-t-find-my-project-in-Search-Why-not" target="_blank" rel="noopener noreferrer">Behance: search behaviour</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204483974-Guide-Featured-Projects" target="_blank" rel="noopener noreferrer">Behance: featured projects</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204484044-Guide-Discover-Creative-Work-on-Behance" target="_blank" rel="noopener noreferrer">Behance: discovery surfaces</a></li></ul>
    `,
  },
  {
    slug: "kak-oformit-kejs-chtoby-ego-zametili-klienty",
    category: "sales",
    readTime: "7 мин",
    readTimeEn: "7 min",
    publishedAt: "2026-08-26",
    updatedAt: "2026-12-06",
    author: {
      name: "Влад Харин",
      nameEn: "Vlad Kharin",
      role: "Founder BeRanked & Lead Product Designer",
      roleEn: "Founder BeRanked & Lead Product Designer",
      avatar: "👨‍💻",
    },
    keywords: [
      "оформление кейса behance",
      "структура кейса behance",
      "обложка behance размеры",
      "формат кейса behance",
    ],
    keywordsEn: [
      "behance case study design",
      "behance project structure",
      "behance cover dimensions",
      "behance image format",
    ],
    // RU
    title: "Как оформить кейс на Behance: структура, обложка и примеры",
    subtitle: "Пошаговая подготовка проекта: что показать, как экспортировать изображения и что проверить перед публикацией",
    excerpt: "Как оформить кейс на Behance: структура с примером, размеры обложки, экспорт из Figma, контакты и чек-лист перед публикацией.",
    categoryLabel: "Конверсия и продажи",
    tableOfContents: [
      { id: "structure", title: "Структура кейса: от задачи до результата" },
      { id: "example", title: "Пример: что изменить в презентации" },
      { id: "cover", title: "Обложка Behance: размер и композиция" },
      { id: "export", title: "Размеры изображений и экспорт из Figma" },
      { id: "cta-footer", title: "Как оформить контакты" },
      { id: "checklist", title: "Чек-лист перед публикацией" },
      { id: "after-publishing", title: "Как проверить проект после публикации" },
      { id: "questions", title: "Частые вопросы" },
      { id: "sources", title: "Официальные источники" },
    ],
    contentHtml: `
      <p>Чтобы оформить кейс на Behance, соберите понятную историю: задача, ваша роль, ключевые решения, итог и контакты. Подготовьте отдельную обложку, проверьте читаемость изображений на телефоне и добавьте теги по содержанию проекта. Красивое оформление помогает объяснить работу, но само по себе не гарантирует клиентов или место в поиске.</p>
      <h2 id="structure">Структура кейса: от задачи до результата</h2>
      <p>Используйте эту последовательность как основу, а не обязательный шаблон. Для айдентики важны носители и правила системы, для интерфейса — сценарии и состояния, для иллюстрации — идея и детали исполнения.</p>
      <ol>
        <li><strong>Обложка и первый экран.</strong> Покажите главный результат и назовите тип работы: например, «Айдентика кофейни» или «Сайт студии интерьеров». Не заставляйте зрителя угадывать, что вы сделали.</li>
        <li><strong>Задача и контекст.</strong> Кому нужен проект, какую проблему решали, какие были ограничения? Достаточно короткого абзаца.</li>
        <li><strong>Ваша роль.</strong> Укажите свой вклад, состав команды и авторов совместной работы. Учебный проект или концепт так и обозначьте.</li>
        <li><strong>Решения и детали.</strong> Выберите несколько ключевых решений и объясните связь с задачей. Чередуйте общий вид с читаемыми фрагментами; не повторяйте один макет на множестве похожих мокапов.</li>
        <li><strong>Результат.</strong> Покажите, что получилось. Если есть подтверждённые результаты запуска, укажите период и способ измерения. Если данных нет, расскажите о созданных материалах и ограничениях — не придумывайте конверсию или рост продаж.</li>
        <li><strong>Контакты.</strong> Скажите, с какими задачами к вам можно обратиться, и оставьте рабочий способ связи.</li>
      </ol>
      <figure>
        <img src="/images/guides/case-structure.svg" alt="Схема кейса из шести блоков: первый экран, задача, роль, решения, результат и контакты" width="960" height="420" loading="lazy" />
        <figcaption>Схема последовательности, а не требование к числу экранов. Один блок может состоять из нескольких изображений и текста.</figcaption>
      </figure>
      <h2 id="example">Пример: что изменить в презентации</h2>
      <p>Представим учебный проект сайта кофейни. Это условный пример, а не история клиента и не измеренный эксперимент.</p>
      <div class="guide-comparison">
        <section><h3>До: набор макетов</h3><p>«Coffee website» и длинная картинка с несколькими экранами. Неясно, для кого сайт, кто его сделал и почему выбран такой дизайн. Текст в мобильной версии слишком мелкий.</p></section>
        <section><h3>После: понятный кейс</h3><p>«Сайт кофейни: меню и заказ навынос». В начале — задача и ваша роль, затем путь от выбора напитка к заказу, крупные детали меню и мобильные состояния. В конце — статус концепта и контакт.</p></section>
      </div>
      <p>Попробуйте сформулировать подпись к каждому экрану: «Что здесь показано и почему это важно для задачи?». Если ответ повторяется, часть изображений можно убрать.</p>
      <h2 id="cover">Обложка Behance: размер и композиция</h2>
      <p>По <a href="https://help.behance.net/hc/en-us/articles/360033998134-Guide-Cover-Images" target="_blank" rel="noopener noreferrer">официальной справке Behance об обложках</a>, исходник должен быть не меньше <strong>808 × 632 px</strong>. Это минимальный размер загрузки, а не обязательный размер всех изображений кейса. Кадрирование настраивается в редакторе Behance.</p>
      <ul>
        <li>Выберите один понятный объект или сильный фрагмент работы вместо коллажа из мелких деталей.</li>
        <li>Проверьте, читается ли композиция в маленьком превью. Если нужен текст, оставьте короткую подпись.</li>
        <li>Не располагайте важные детали вплотную к краям; проверьте фактический кроп перед сохранением.</li>
        <li>Обложка должна соответствовать содержанию проекта. Красивый, но посторонний кадр создаёт неверное ожидание.</li>
      </ul>
      <h2 id="export">Размеры изображений и экспорт из Figma</h2>
      <p>Размер обложки и ширина контента — разные параметры. В <a href="https://help.behance.net/hc/en-us/articles/204484614-Guide-Formatting-Images-For-Display-On-Behance" target="_blank" rel="noopener noreferrer">справке по форматам изображений</a> Behance указывает отображение контента шириной 1400 px и до 2800 px при раскрытии. Рекомендация сервиса — JPEG/PNG шириной до 2800 px и размером до 10 МБ на изображение; цветовое пространство RGB. PDF напрямую в проект не загружается.</p>
      <ol>
        <li>Разделите макет в Figma на смысловые фреймы: первый экран, контекст, решения, детали, итог. Так проще менять порядок и исправлять отдельные части.</li>
        <li>Например, для фрейма шириной 1400 px экспорт 1× даст 1400 px, а 2× — 2800 px. Более крупный файл не исправит исходно размытый мокап.</li>
        <li>Для фотографий попробуйте JPEG; для схем и мелких элементов сравните с PNG. Откройте экспортированный файл и проверьте детали и вес.</li>
        <li>Добавляйте заголовки и пояснения текстовыми блоками редактора, когда это уместно. Не прячьте всю историю в одну картинку.</li>
        <li>Проверьте опубликованный предпросмотр на телефоне: мелкие подписи, огромные пустые интервалы и слишком тяжёлые изображения мешают чтению.</li>
      </ol>
      <p>Справка платформы может меняться. Технические параметры по указанным источникам проверены 6 декабря 2026 года; перед большим обновлением портфолио сверьтесь с ними ещё раз.</p>
      <h2 id="cta-footer">Как оформить контакты</h2>
      <p>Завершите проект конкретной фразой: «Проектирую сайты для небольших брендов. В запросе расскажите о задаче, сроках и объёме работы». Добавьте свой рабочий email или ссылку на портфолио и проверьте, что ими можно воспользоваться. Не публикуйте личные данные заказчика без согласия.</p>
      <h2 id="checklist">Чек-лист перед публикацией</h2>
      <ul>
        <li>Из названия и первого экрана понятны тип проекта и его результат.</li>
        <li>Указаны ваша роль, соавторы и статус работы: запущенный проект, концепт или учебная задача.</li>
        <li>Обложка читается в превью, а кадрирование не обрезает важные детали.</li>
        <li>Текст и изображения читаемы на телефоне; ссылки и контакты работают.</li>
        <li>Результаты подтверждены данными либо честно описаны без вымышленных цифр.</li>
        <li>Теги соответствуют работе. Для старта посмотрите <a href="/tags">подборки тегов по направлениям</a> и <a href="/guides/kak-pravilno-podbirat-tegi-na-behance">гайд по их выбору</a>.</li>
      </ul>
      <h2 id="after-publishing">Как проверить проект после публикации</h2>
      <p>Сначала откройте ссылку без входа в Behance и убедитесь, что проект доступен. Затем запишите дату публикации, выбранные теги и исходные показатели. Меняйте оформление осмысленно и отмечайте даты изменений: иначе трудно понять, что совпало с изменением просмотров.</p>
      <p>В BeRanked можно проверить позиции проекта по тегам в пределах отслеживаемого ТОП-100. Это измерение видимости в поиске, а не числа клиентов или всей аудитории Behance. Начните с <a href="/demo">демонстрации отчёта</a>; условия доступа указаны на <a href="/plans">странице тарифов</a>, порядок добавления проекта — в <a href="/help">инструкции</a>. Если просмотров мало, дополнительно прочитайте <a href="/guides/5-oshibok-v-tegakh-iz-za-kotorykh-kejs-ne-vidyat">разбор ошибок в тегах</a>.</p>
      <h2 id="questions">Частые вопросы</h2>
      <h3>Делать одну длинную картинку или несколько блоков?</h3>
      <p>Для истории с разными разделами удобнее несколько изображений и текстовых блоков: их легче обновлять и переставлять. Единого обязательного числа экранов нет. Выбирайте формат по содержанию и проверяйте чтение на телефоне.</p>
      <h3>Можно ли выложить кейс из Figma в PDF?</h3>
      <p>Behance не принимает прямую загрузку PDF в проект. Экспортируйте нужные фреймы в поддерживаемые изображения и соберите историю в редакторе.</p>
      <h3>Почему после обновления оформления не выросли просмотры?</h3>
      <p>Оформление — только часть работы. Проверьте публичность проекта, соответствие тегов и спрос на тему. Изменение позиций, сезонность и источники переходов тоже могут влиять на просмотры; обновление обложки не гарантирует роста.</p>
      <h2 id="sources">Официальные источники</h2>
      <ul>
        <li><a href="https://help.behance.net/hc/en-us/articles/360033998134-Guide-Cover-Images" target="_blank" rel="noopener noreferrer">Behance Help Center: обложки проектов</a>.</li>
        <li><a href="https://help.behance.net/hc/en-us/articles/204484614-Guide-Formatting-Images-For-Display-On-Behance" target="_blank" rel="noopener noreferrer">Behance Help Center: форматы и отображение изображений</a>.</li>
      </ul>
    `,

    // EN
    titleEn: "How to Create a Behance Case Study: Structure, Cover and Examples",
    subtitleEn: "Prepare your project step by step: what to show, how to export images and what to check before publishing",
    excerptEn: "A practical Behance case study guide: project structure, a before-and-after example, cover dimensions, Figma export and a publishing checklist.",
    categoryLabelEn: "Conversion & Sales",
    tableOfContentsEn: [
      { id: "structure", title: "Structure: from the brief to the outcome" },
      { id: "example", title: "Example: improve the presentation" },
      { id: "cover", title: "Behance cover size and composition" },
      { id: "export", title: "Image dimensions and Figma export" },
      { id: "cta-footer", title: "Contact details" },
      { id: "checklist", title: "Publishing checklist" },
      { id: "after-publishing", title: "Check the published project" },
      { id: "questions", title: "Common questions" },
      { id: "sources", title: "Official sources" },
    ],
    contentHtmlEn: `
      <p>A useful Behance case study explains the brief, your role, the key decisions and the outcome. Add a dedicated cover, check image readability on a phone and choose tags that describe the work. Presentation alone does not guarantee clients or a search ranking.</p>
      <h2 id="structure">Structure: from the brief to the outcome</h2>
      <p>Use this sequence as a starting point. Brand projects may need applications and system rules; interface work needs flows and states; illustration needs an idea and execution details.</p>
      <ol>
        <li><strong>Opening.</strong> Show the main result and name the work: for example, a café identity or an interior studio website.</li>
        <li><strong>Context.</strong> Explain the audience, problem and constraints in a short paragraph.</li>
        <li><strong>Your role.</strong> Credit collaborators and identify your contribution. Label a concept or student project clearly.</li>
        <li><strong>Decisions.</strong> Explain a few important choices. Alternate overall views with readable details instead of repeating similar mockups.</li>
        <li><strong>Outcome.</strong> Show the delivered work. Include business results only when you have evidence, dates and a measurement method. Otherwise describe deliverables and limitations.</li>
        <li><strong>Contact.</strong> State what you can help with and provide a working way to get in touch.</li>
      </ol>
      <figure>
        <img src="/images/guides/case-structure.svg" alt="Six-part case study outline: opening, context, role, decisions, outcome and contact" width="960" height="420" loading="lazy" />
        <figcaption>A sequence, not a required screen count. Each section can combine several images and text blocks.</figcaption>
      </figure>
      <h2 id="example">Example: improve the presentation</h2>
      <p>Imagine a student café website. This is a fictional example, not a client result or a measured experiment.</p>
      <div class="guide-comparison">
        <section><h3>Before: a set of screens</h3><p>“Coffee website” followed by a long image. There is no brief, author contribution or explanation. Small captions are unreadable on a phone.</p></section>
        <section><h3>After: a clear story</h3><p>“Café website: menu and takeaway orders”. Start with the problem and your role, explain the ordering journey, show menu details and mobile states, then label the concept and add a contact.</p></section>
      </div>
      <p>For each screen, answer: “What does this show, and why does it matter to the brief?” Repeated answers can reveal images you do not need.</p>
      <h2 id="cover">Behance cover size and composition</h2>
      <p>The <a href="https://help.behance.net/hc/en-us/articles/360033998134-Guide-Cover-Images" target="_blank" rel="noopener noreferrer">official cover guide</a> specifies a minimum upload of <strong>808 × 632 px</strong>. This is a cover minimum, not the size for every project image. Check the crop in the Behance editor.</p>
      <ul><li>Use one clear subject rather than many tiny details.</li><li>Review the cover at thumbnail size; keep any text short.</li><li>Keep important details away from crop boundaries.</li><li>Make the cover representative of the actual work.</li></ul>
      <h2 id="export">Image dimensions and Figma export</h2>
      <p>Cover dimensions differ from content width. The <a href="https://help.behance.net/hc/en-us/articles/204484614-Guide-Formatting-Images-For-Display-On-Behance" target="_blank" rel="noopener noreferrer">official image guide</a> describes 1400 px project display and up to 2800 px in lightbox view. It suggests JPEG/PNG images up to 2800 px wide and 10 MB, using RGB. Direct PDF uploads are unsupported.</p>
      <ol>
        <li>Split your Figma layout into meaningful frames so you can reorder or update sections separately.</li>
        <li>A 1400 px frame exported at 1× produces 1400 px; at 2× it produces 2800 px. Enlarging a blurry source does not restore detail.</li>
        <li>Compare JPEG for photography with PNG for diagrams and fine detail. Inspect the exported image and file size.</li>
        <li>Use editor text blocks for explanations where appropriate, rather than baking the entire story into one image.</li>
        <li>Review the preview on a phone for tiny captions, excessive empty space and heavy images.</li>
      </ol>
      <p>These published specifications were checked on December 6, 2026. Recheck the linked sources before a major portfolio update.</p>
      <h2 id="cta-footer">Contact details</h2>
      <p>Be specific: “I design websites for small brands. Tell me about your brief, scope and deadline.” Include your working email or portfolio link and test it. Do not publish a client's private contact details without permission.</p>
      <h2 id="checklist">Publishing checklist</h2>
      <ul>
        <li>The title and opening communicate the type of work and result.</li>
        <li>Your role, collaborators and project status are clear.</li>
        <li>The cover remains readable after cropping.</li>
        <li>Images and text work on a phone; links and contacts work.</li>
        <li>Claims are supported, without invented business metrics.</li>
        <li>Tags describe the project. Explore <a href="/tags">tag collections by niche</a> and the <a href="/guides/kak-pravilno-podbirat-tegi-na-behance">tag selection guide</a>.</li>
      </ul>
      <h2 id="after-publishing">Check the published project</h2>
      <p>Open the project while signed out of Behance to confirm public access. Record its publication date, tags and initial metrics. Note later changes so you can distinguish observations from assumptions.</p>
      <p>BeRanked checks project positions by tag within the tracked top 100. This measures search visibility, not clients or the entire Behance audience. Start with the <a href="/demo">report demo</a>, review <a href="/plans">access and pricing</a>, and follow the <a href="/help">project setup instructions</a>. For low views, also read the <a href="/guides/5-oshibok-v-tegakh-iz-za-kotorykh-kejs-ne-vidyat">tag mistakes guide</a>.</p>
      <h2 id="questions">Common questions</h2>
      <h3>One long image or several sections?</h3><p>Several images and text blocks make a multi-part story easier to update. There is no universally required screen count. Choose based on the content and test phone readability.</p>
      <h3>Can I upload a Figma PDF?</h3><p>Direct PDF uploads are unsupported. Export relevant frames as supported images and assemble the story in the editor.</p>
      <h3>Why did a redesign not increase views?</h3><p>Check public access, tag relevance and demand. Rankings, seasonality and referral sources can affect views too; changing a cover does not guarantee growth.</p>
      <h2 id="sources">Official sources</h2>
      <ul><li><a href="https://help.behance.net/hc/en-us/articles/360033998134-Guide-Cover-Images" target="_blank" rel="noopener noreferrer">Behance Help Center: cover images</a>.</li><li><a href="https://help.behance.net/hc/en-us/articles/204484614-Guide-Formatting-Images-For-Display-On-Behance" target="_blank" rel="noopener noreferrer">Behance Help Center: image formatting</a>.</li></ul>
    `,
  },
  {
    slug: "analiz-konkurentov-na-behance-cherez-tegi",
    category: "tags",
    readTime: "3 мин",
    readTimeEn: "2 min",
    publishedAt: "2026-08-28",
    updatedAt: "2026-12-06",
    author: {
      name: "Влад Харин",
      nameEn: "Vlad Kharin",
      role: "Founder BeRanked & Lead Product Designer",
      roleEn: "Founder BeRanked & Lead Product Designer",
      avatar: "👨‍💻",
    },
    keywords: [
      "анализ конкурентов behance",
      "теги конкурентов behance",
      "тренды behance 2026",
    ],
    keywordsEn: [
      "competitor analysis behance",
      "competitor tags behance",
      "behance trends 2026",
    ],
    // RU
    title: "Анализ проектов на Behance: как собрать и проверить идеи для тегов",
    subtitle: "Сравнивайте похожие работы, проверяйте релевантность фраз и фиксируйте собственные результаты",
    excerpt: "Как изучать теги похожих проектов на Behance: таблица наблюдений, примеры отбора и проверка гипотез без выдуманного спроса и обещаний первого места.",
    categoryLabel: "Анализ рынка и трендов",
    tableOfContents: [
      {"id": "find-gaps", "title": "Выберите сопоставимые проекты"},
      {"id": "comparison", "title": "Соберите таблицу наблюдений"},
      {"id": "rising-tags", "title": "Проверьте идеи, а не моду"},
      {"id": "measurement", "title": "Измерьте результат на своём проекте"},
      {"id": "sources", "title": "Официальные источники"},
    ],
    contentHtml: `
      <h2 id="find-gaps">Выберите сопоставимые проекты</h2><p>Начните с задачи своего кейса: например, айдентика кофейни с упаковкой. Сравнивайте её с похожими работами, а не с любыми популярными проектами в разделе Design. Запишите запрос и выбранные фильтры, чтобы позднее повторить поиск.</p>
      <p>Возьмите небольшую выборку, например пять проектов. Это удобный объём для ручного разбора, а не статистически представительная выборка и не обязательное число.</p>
      <h2 id="comparison">Соберите таблицу наблюдений</h2><p>Для каждого проекта запишите ссылку, тип работы, видимые теги и причину, по которой фраза подходит вашему кейсу. Отдельно помечайте догадки: неизвестное число запросов нельзя заменять предположением о высоком спросе.</p>
      <table><thead><tr><th>Фраза</th><th>Что есть в нашем кейсе</th><th>Решение</th></tr></thead><tbody><tr><td>coffee branding</td><td>Айдентика кофейни</td><td>Проверить выдачу и оставить как кандидата</td></tr><tr><td>packaging design</td><td>Стаканы и пачки кофе</td><td>Подходит показанной части работы</td></tr><tr><td>3d animation</td><td>Только статичные фотографии</td><td>Не использовать</td></tr></tbody></table>
      <p>Это учебный пример, а не результаты измерения популярности. Совпадение тегов у лидеров не доказывает, что именно эти слова привели их наверх.</p>
      <h2 id="rising-tags">Проверьте идеи, а не моду</h2><p>Для каждого кандидата откройте поиск и оцените, соответствуют ли найденные работы нужной задаче. В каталоге <a href="/tags">подборок по направлениям</a> можно найти дополнительные формулировки.</p>
      <p>Термины <code>spatial ui</code> или <code>bento grid</code> подходят только проектам, где действительно есть такая работа. Их новизна сама по себе не подтверждает ни рост спроса, ни низкую конкуренцию. BeRanked не измеряет частотность поисковых запросов и не присваивает тегам оценку Rising Tags.</p>
      <h2 id="measurement">Измерьте результат на своём проекте</h2><ol><li>Выберите небольшой релевантный набор по <a href="/guides/kak-pravilno-podbirat-tegi-na-behance">гайду о тегах</a>.</li><li>Сохраните исходный набор и завершённые проверки позиций.</li><li>Внесите понятное изменение и запишите дату.</li><li>Сравните несколько последующих измерений при тех же условиях; просмотры и обращения учитывайте отдельно.</li></ol><p>Не копируйте чужие тексты и не используйте название чужого бренда, если оно не относится к работе. Высокое место по одной фразе не означает свободную коммерческую нишу.</p><h2 id="sources">Официальные источники</h2><ul><li><a href="https://help.behance.net/hc/en-us/articles/204483864-Guide-Search-Filter-Creative-Work" target="_blank" rel="noopener noreferrer">Behance: поиск похожих работ</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags" target="_blank" rel="noopener noreferrer">Behance: назначение Project Tags</a></li></ul>
    `,

    // EN
    titleEn: "Analysing Behance Projects: Finding and Testing Tag Ideas",
    subtitleEn: "Compare similar work, check relevance and record your own results",
    excerptEn: "Build a small competitor research table, evaluate tag ideas and test changes without invented demand data or promises of first place.",
    categoryLabelEn: "Market & Trends",
    tableOfContentsEn: [
      {"id": "find-gaps", "title": "Choose comparable projects"},
      {"id": "comparison", "title": "Build an observation table"},
      {"id": "rising-tags", "title": "Check relevance before trends"},
      {"id": "measurement", "title": "Measure your own results"},
      {"id": "sources", "title": "Official sources"},
    ],
    contentHtmlEn: `
      <h2 id="find-gaps">Choose comparable projects</h2><p>Define your deliverable first: for example, a coffee shop identity with packaging. Compare similar projects, not every popular design project. Save the query and filters. A small sample such as five projects is manageable for manual review; it is not statistically representative.</p>
      <h2 id="comparison">Build an observation table</h2><p>Record the URL, deliverable, visible tags and why each phrase fits your work. Keep assumptions separate from observations.</p>
      <table><thead><tr><th>Phrase</th><th>Our work</th><th>Decision</th></tr></thead><tbody><tr><td>coffee branding</td><td>Coffee shop identity</td><td>Inspect results; keep as a candidate</td></tr><tr><td>packaging design</td><td>Cups and coffee bags</td><td>Relevant to the work shown</td></tr><tr><td>3d animation</td><td>Only still photographs</td><td>Exclude</td></tr></tbody></table>
      <p>This is an illustrative example, not measured popularity data. Shared tags among leading projects do not prove that the tags caused their positions.</p>
      <h2 id="rising-tags">Check relevance before trends</h2><p>Search each candidate and inspect whether the results match your intended work. Explore the <a href="/tags">tag catalogue</a> for more wording ideas.</p>
      <p>Spatial ui or bento grid only fits work that actually uses those ideas. A new term does not establish growing demand or low competition. BeRanked does not measure query volume or provide a Rising Tags score.</p>
      <h2 id="measurement">Measure your own results</h2><ol><li>Choose relevant phrases using the <a href="/guides/kak-pravilno-podbirat-tegi-na-behance">tag guide</a>.</li><li>Save the initial set and completed rank checks.</li><li>Make an identifiable change and record its date.</li><li>Compare several later measurements under the same conditions, recording views and enquiries separately.</li></ol><p>Do not copy project descriptions or add unrelated brands. A high position for one phrase does not establish an untapped commercial niche.</p><h2 id="sources">Official sources</h2><ul><li><a href="https://help.behance.net/hc/en-us/articles/204483864-Guide-Search-Filter-Creative-Work" target="_blank" rel="noopener noreferrer">Behance: searching similar work</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags" target="_blank" rel="noopener noreferrer">Behance: project tags</a></li></ul>
    `,
  },
];

export const getLocalizedArticle = (article: GuideArticle, lang: string) => {
  const isEn = lang === "en";
  return {
    slug: article.slug,
    category: article.category,
    publishedAt: article.publishedAt,
    updatedAt: article.updatedAt,
    title: isEn ? article.titleEn : article.title,
    subtitle: isEn ? article.subtitleEn : article.subtitle,
    excerpt: isEn ? article.excerptEn : article.excerpt,
    categoryLabel: isEn ? article.categoryLabelEn : article.categoryLabel,
    readTime: isEn ? article.readTimeEn : article.readTime,
    tableOfContents: isEn ? article.tableOfContentsEn : article.tableOfContents,
    contentHtml: isEn ? article.contentHtmlEn : article.contentHtml,
    keywords: isEn ? article.keywordsEn : article.keywords,
    author: {
      avatar: article.author.avatar,
      name: isEn ? article.author.nameEn : article.author.name,
      role: isEn ? article.author.roleEn : article.author.role,
    },
  };
};
