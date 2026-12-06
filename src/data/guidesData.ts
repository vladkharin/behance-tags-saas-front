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
    readTime: "8 мин",
    readTimeEn: "8 min",
    publishedAt: "2026-08-22",
    updatedAt: "2026-08-30",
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
    title: "Как вывести кейс в ТОП поиска Behance: пошаговый план от публикации до первых заказов",
    subtitle: "Алгоритм продвижения проекта на первые строчки выдачи без накруток и серых схем",
    excerpt: "Что влияет на ранжирование проектов на Behance в первые 48 часов. Как собрать первые просмотры, удержать внимание и зафиксироваться в первой десятке поиска по ключевым тегам.",
    categoryLabel: "Продвижение кейсов",
    tableOfContents: [
      { id: "golden-hours", title: "Правило первых 48 часов: как работает momentum" },
      { id: "cover-impact", title: "Обложка кейса: CTR решает всё" },
      { id: "timing", title: "Время публикации: когда заливать проект" },
      { id: "external-traffic", title: "Привлечение внешнего трафика для буста" },
      { id: "tag-tuning", title: "Докрутка тегов на 3-й день: замена неработающих" },
    ],
    contentHtml: `
      <h2 id="golden-hours">Правило первых 48 часов: как работает momentum</h2>
      <p>Когда вы публикуете новый проект, алгоритм Behance помещает его в специальный «инкубатор новинок». В первые 24–48 часов система замеряет <strong>Velocity Score</strong> (скорость набора просмотров, лайков и глубину скролла).</p>
      <p>Если проект быстро привлекает внимание, алгоритм повышает его ранги в поисковой выдаче по указанным тегам.</p>

      <h2 id="cover-impact">Обложка кейса: CTR решает всё</h2>
      <p>Если превью-картинка (Cover) размытая или перегруженная — на нее просто никто не нажмет в поисковой сетке. Делайте один крупный фокусный элемент и высокий контраст.</p>

      <h2 id="timing">Время публикации: когда заливать проект</h2>
      <p>Лучшее время для публикации: <strong>вторник, среда или четверг с 15:00 до 18:00 по московскому времени (12:00–15:00 UTC)</strong>, когда Европа активна, а в США начинается рабочий день.</p>

      <h2 id="tag-tuning">Докрутка тегов на 3-й день: замена неработающих</h2>
      <p>Через 3–4 дня после старта проверьте позиции в BeRanked. Если по широкому тегу проект висит на 84 месте, а по узкому влетел на #3 место — замените слабый тег на более узкий синоним.</p>
    `,

    // EN
    titleEn: "How to Rank Your Behance Project in TOP Search: Step-by-Step Growth Playbook",
    subtitleEn: "Organic ranking strategy to reach search results and attract inbound client leads without spam or fake likes",
    excerptEn: "Discover what drives Behance search ranking during the critical first 48 hours. How to optimize cover CTR, schedule publishing, and refine keywords to secure long-term TOP-10 visibility.",
    categoryLabelEn: "Case Promotion",
    tableOfContentsEn: [
      { id: "golden-hours", title: "The 48-Hour Golden Window & Velocity Score" },
      { id: "cover-impact", title: "Project Cover: Why CTR Controls Search Ranks" },
      { id: "timing", title: "Optimal Publishing Schedule" },
      { id: "external-traffic", title: "Driving Initial External Traffic" },
      { id: "tag-tuning", title: "Day 3 Keyword Fine-Tuning" },
    ],
    contentHtmlEn: `
      <h2 id="golden-hours">The 48-Hour Golden Window & Velocity Score</h2>
      <p>When you publish a new project, Behance evaluates your <strong>Velocity Score</strong> (rate of initial impressions, appreciations, and scroll depth) during the first 24–48 hours.</p>
      <p>High initial engagement signals high quality, prompting the search algorithm to boost your keyword rankings.</p>

      <h2 id="cover-impact">Project Cover: Why CTR Controls Search Ranks</h2>
      <p>Your cover image (808 × 632 px) must have a single bold focal point, high contrast against both light and dark themes, and zero illegible micro-text.</p>

      <h2 id="timing">Optimal Publishing Schedule</h2>
      <p>Publish on <strong>Tuesday, Wednesday, or Thursday between 12:00–15:00 UTC</strong> to overlap with active European business hours and the morning workday in the US.</p>

      <h2 id="tag-tuning">Day 3 Keyword Fine-Tuning</h2>
      <p>Inspect your positions in BeRanked on Day 3. Replace keywords ranked below #50 with sharper, low-competition niche alternatives.</p>
    `,
  },
  {
    slug: "5-oshibok-v-tegakh-iz-za-kotorykh-kejs-ne-vidyat",
    category: "mistakes",
    readTime: "6 мин",
    readTimeEn: "6 min",
    publishedAt: "2026-08-24",
    updatedAt: "2026-08-30",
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
    title: "5 фатальных ошибок в тегах на Behance, из-за которых кейс теряет 90% просмотров",
    subtitle: "Проверьте свои проекты: типичные промахи, которые хоронят даже сильные дизайн-кейсы",
    excerpt: "Разбор реальных ошибок дизайнеров: дублирование тегов, использование нерелевантных модных слов, опечатки и игнорирование языковых стандартов поисковика.",
    categoryLabel: "Ошибки и антипаттерны",
    tableOfContents: [
      { id: "error-1", title: "Ошибка 1: Теги-призраки (одиночные общие слова)" },
      { id: "error-2", title: "Ошибка 2: Русскоязычные теги" },
      { id: "error-3", title: "Ошибка 3: Спам нерелевантными трендовыми словами" },
      { id: "error-4", title: "Ошибка 4: Забытые и заброшенные проекты" },
      { id: "error-5", title: "Ошибка 5: Отсутствие трекинга позиций" },
    ],
    contentHtml: `
      <h2 id="error-1">Ошибка 1: Теги-призраки (слишком широкие одиночные слова)</h2>
      <p>Слова вроде <code>art</code>, <code>design</code>, <code>creative</code> имеют миллионы конкурентов. Ваш кейс затеряется на 50 000-й странице за пару секунд. Конкретизируйте: <code>saas product design</code> или <code>b2b platform</code>.</p>

      <h2 id="error-2">Ошибка 2: Русскоязычные теги</h2>
      <p>Алгоритм оптимизирован под английский язык. 100% тегов должны быть на чистом английском без транслита.</p>

      <h2 id="error-3">Ошибка 3: Спам нерелевантными словами</h2>
      <p>Попытка поставить <code>crypto</code> в кейс про мебель приводит к высокому Bounce Rate и пессимизации алгоритмом.</p>

      <h2 id="error-4">Ошибка 4: Забытые и заброшенные проекты</h2>
      <p>Теги можно и нужно обновлять! Освежив 3–4 тега в старом кейсе, вы вернете ему поисковый трафик.</p>
    `,

    // EN
    titleEn: "5 Fatal Behance Tag Mistakes That Kill 90% of Your Organic Search Views",
    subtitleEn: "Audit your projects: common traps that bury even world-class design case studies in search obscurity",
    excerptEn: "Breakdown of common designer mistakes: ultra-broad ghost tags, non-English keywords, trend spamming, and neglecting continuous rank tracking.",
    categoryLabelEn: "Common Mistakes",
    tableOfContentsEn: [
      { id: "error-1", title: "Mistake 1: Ghost Tags (Ultra-Broad Single Words)" },
      { id: "error-2", title: "Mistake 2: Non-English Keywords" },
      { id: "error-3", title: "Mistake 3: Irrelevant Buzzword Spamming" },
      { id: "error-4", title: "Mistake 4: Abandoning Past Published Projects" },
      { id: "error-5", title: "Mistake 5: Flying Blind Without Rank Tracking" },
    ],
    contentHtmlEn: `
      <h2 id="error-1">Mistake 1: Ghost Tags (Ultra-Broad Words)</h2>
      <p>Words like <code>design</code>, <code>art</code>, and <code>creative</code> have over 15M competing items. Your case is buried on page 5,000 immediately. Use specific two-word terms like <code>saas product design</code>.</p>

      <h2 id="error-2">Mistake 2: Non-English Keywords</h2>
      <p>The global Behance search engine is powered by English morphology. Always write tags in proper English.</p>

      <h2 id="error-3">Mistake 3: Irrelevant Buzzword Spamming</h2>
      <p>Putting <code>ai</code> into a furniture catalog triggers high bounce rates and search penalties.</p>

      <h2 id="error-4">Mistake 4: Abandoning Published Projects</h2>
      <p>Tags can be edited anytime! Refreshing 3 tags in a 6-month-old project reignites inbound client discovery.</p>
    `,
  },
  {
    slug: "algoritmy-poiska-i-rekomendatsij-behance",
    category: "algorithms",
    readTime: "9 мин",
    readTimeEn: "9 min",
    publishedAt: "2026-08-25",
    updatedAt: "2026-08-30",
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
    title: "Как на самом деле работают алгоритмы поиска Behance: разбор выдачи, кураторских лент и трендов",
    subtitle: "Технический взгляд под капот платформы: факторы ранжирования, влияние кураторов и механика поиска",
    excerpt: "Из чего складывается позиция проекта в поисковой выдаче. Роль текстовых совпадений, вовлеченности аудитории и кураторских наград (Curated Ribbons).",
    categoryLabel: "Алгоритмы платформы",
    tableOfContents: [
      { id: "search-vs-feed", title: "Поиск против Ленты: два разных мира" },
      { id: "ranking-factors", title: "Главные факторы ранжирования поисковой выдачи" },
      { id: "curated-galleries", title: "Кураторские галереи (Ribbons) и их влияние на SEO" },
    ],
    contentHtml: `
      <h2 id="search-vs-feed">Поиск против Ленты: два разных мира</h2>
      <p>Лента (Discover Feed) дает короткий всплеск и гаснет. Поиск (Search) обеспечивает непрерывный поток заказчиков годами.</p>

      <h2 id="ranking-factors">Главные факторы ранжирования поисковой выдачи</h2>
      <ul>
        <li><strong>Text Relevance:</strong> точное совпадение тега и названия.</li>
        <li><strong>Engagement Rate:</strong> соотношение лайков к просмотрам (8–15%).</li>
        <li><strong>Moodboard Saves:</strong> добавление в коллекции кураторами и арт-директорами.</li>
      </ul>
    `,

    // EN
    titleEn: "How the Behance Algorithm Actually Works: Search Engine, Curated Ribbons & Trends",
    subtitleEn: "Engineering perspective under the hood: ranking signals, curation criteria, and search mechanics",
    excerptEn: "Breakdown of factors determining your project's search placement. Textual relevance, velocity signals, moodboard saves, and curated Adobe ribbons.",
    categoryLabelEn: "Platform Algorithms",
    tableOfContentsEn: [
      { id: "search-vs-feed", title: "Search Results vs. Discover Feed" },
      { id: "ranking-factors", title: "Core Search Ranking Signals" },
      { id: "curated-galleries", title: "Curated Ribbons & Their SEO Weight" },
    ],
    contentHtmlEn: `
      <h2 id="search-vs-feed">Search Results vs. Discover Feed</h2>
      <p>The Discover Feed generates a brief viral spike, while Search delivers continuous inbound business inquiries for months.</p>

      <h2 id="ranking-factors">Core Search Ranking Signals</h2>
      <ul>
        <li><strong>Exact Text Relevance:</strong> matching custom tags and project titles.</li>
        <li><strong>Engagement Ratio:</strong> ratio of appreciations to views (8–15%).</li>
        <li><strong>Moodboard Saves:</strong> key signal indicating bookmarking by art directors.</li>
      </ul>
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
    readTime: "6 мин",
    readTimeEn: "6 min",
    publishedAt: "2026-08-28",
    updatedAt: "2026-08-30",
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
    title: "Как подсматривать теги у конкурентов на Behance и находить свободные ниши с высоким спросом",
    subtitle: "Практическая разведка: как анализировать ТОП-10 проектов вашей категории и занимать свободные слоты",
    excerpt: "Методика конкурентного анализа на Behance. Как находить растущие низкоконкурентные теги (Rising Tags) и быстро занимать первые строчки в поиске.",
    categoryLabel: "Анализ рынка и трендов",
    tableOfContents: [
      { id: "find-gaps", title: "Как находить «дыры» в семантике конкурентов" },
      { id: "rising-tags", title: "Охота за растущими тегами (Rising Tags)" },
    ],
    contentHtml: `
      <h2 id="find-gaps">Как находить «дыры» в семантике конкурентов</h2>
      <p>Смотрите, какие нишевые теги упускают лидеры ниши, и забирайте целевых заказчиков себе.</p>
      <h2 id="rising-tags">Охота за растущими тегами (Rising Tags)</h2>
      <p>Внедряйте свежие термины (например, <code>spatial ui</code>, <code>bento grid</code>) раньше других.</p>
    `,

    // EN
    titleEn: "How to Spy on Competitor Tags on Behance & Unlock High-Demand Niche Keywords",
    subtitleEn: "Competitive keyword intelligence: analyzing TOP-10 category leaders to claim open ranking slots",
    excerptEn: "Learn how to spot semantic gaps in competitor projects, target high-intent long-tail keywords, and leverage rising micro-trends.",
    categoryLabelEn: "Market & Trends",
    tableOfContentsEn: [
      { id: "find-gaps", title: "Spotting Gaps in Competitor Semantics" },
      { id: "rising-tags", title: "Hunting for Rising Trend Tags" },
    ],
    contentHtmlEn: `
      <h2 id="find-gaps">Spotting Gaps in Competitor Semantics</h2>
      <p>Identify narrow keywords that category leaders overlook, and claim #1 rank positions for specific commercial buyers.</p>
      <h2 id="rising-tags">Hunting for Rising Trend Tags</h2>
      <p>Adopt emerging design terms (such as <code>spatial ui</code>, <code>bento grid</code>) before everyone else does.</p>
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
