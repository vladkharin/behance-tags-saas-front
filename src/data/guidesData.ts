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
    readTime: "9 мин",
    readTimeEn: "9 min",
    publishedAt: "2026-08-20",
    updatedAt: "2026-12-19",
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
      "теги для брендинга, UI/UX и 3D",
      "генератор тегов behance",
      "лучшие теги для behance",
      "behance tags",
      "поиск behance",
    ],
    keywordsEn: [
      "behance tags",
      "best tags for behance",
      "tags for branding, UI/UX and 3D",
      "behance tag generator",
      "behance seo",
      "how to choose behance tags",
      "behance search optimization",
    ],
    // RU
    title: "Теги для Behance: как подобрать ключевые слова для проекта",
    subtitle: "В опубликованном кейсе откройте «Редактировать проект» → «Настройки» → «Информация о проекте» → «Теги». Введите до 10 фраз по одной и нажмите «Обновить проект».",
    excerpt: "Как выбрать до 10 тегов Behance, проверить запросы и сравнить позиции проекта. Примеры наборов и ответы на вопросы без обещаний гарантированного ТОП-10.",
    categoryLabel: "Теги и ключевые слова",
    tableOfContents: [
      { id: "tag-list-helper", title: "Подготовить свой список тегов" },
      { id: "intro", title: "Что поиск Behance учитывает" },
      { id: "add-project-tags", title: "Как добавить теги: шаги со скриншотами" },
      { id: "rule-of-10", title: "Как выбрать до 10 тегов" },
      { id: "strategy-pyramid", title: "Примеры тегов по направлениям" },
      { id: "format-rules", title: "Язык и формат тегов" },
      { id: "checklist", title: "Как проверить результат" },
      { id: "rank-check-journal", title: "Журнал проверок и пустой CSV" },
      { id: "questions", title: "Частые вопросы" },
      { id: "sources", title: "Официальные источники" },
    ],
    contentHtml: `
      <p>Уже есть свои фразы? <a href="#tag-list-helper">Подготовьте список к копированию</a>, затем проверьте релевантность тегов по шагам ниже.</p>
      <p>Например, для лендинга вставьте «web design, landing page, web design» и выберите разделение запятыми. После очистки останутся web design и landing page. Перенесите их в аудит и добавьте название и описание. Если заголовок остался от проекта упаковки, исправьте его и сравните две проверки.</p>
      <h2 id="intro">Что поиск Behance учитывает</h2>
      <p>Теги помогают описать проект короткими поисковыми фразами. По справке Behance поиск сопоставляет запрос с названием проекта, Project Tags и Creative Fields. Поэтому начните с точного названия и подходящего творческого направления, затем заполните теги.</p>
      <p>Удачные ключевые слова не гарантируют просмотры или заказы. Позиция зависит также от запроса, сортировки и реакции аудитории. Отсутствие проекта в первых результатах по слову <code>design</code> ещё не означает, что он нигде не находится.</p>
      <h2 id="add-project-tags">Как добавить теги в Behance: пошагово на своём проекте</h2>
      <p>Покажем браузерный редактор опубликованного <a href="https://www.behance.net/gallery/255061209/BeRanked-SaaS-Dashboard-UIUX-for-Behance-Search" target="_blank" rel="noopener noreferrer">кейса BeRanked</a>. Кадры сняты 12 декабря 2026 года в русском интерфейсе; подписи в другой локали могут отличаться. Наши десять тегов сохранены для дневника позиций: это пример устройства поля, а не универсальный набор для копирования.</p>
      <h3>1. Откройте редактор своей работы</h3>
      <p>Войдите в свой аккаунт Behance, откройте нужный проект из профиля и нажмите <strong>«Редактировать проект»</strong> под названием. До изменения тегов запишите нынешние фразы и результат последней проверки; если замера ещё нет, отметьте это в журнале. В редакторе откройте <strong>«Настройки»</strong> справа — значок шестерёнки. Для нового проекта переход к настройкам описан в <a href="https://help.behance.net/hc/en-us/articles/204483684-Guide-Create-Publish-A-Project" target="_blank" rel="noopener noreferrer">инструкции Behance по публикации (на английском)</a>.</p>
      <figure><a href="/images/guides/behance-project-tags/ru-open-editor.jpg" target="_blank" rel="noopener noreferrer"><img src="/images/guides/behance-project-tags/ru-open-editor.jpg" alt="Ссылка «Редактировать проект» под названием собственного кейса BeRanked" width="740" height="75" loading="lazy" decoding="async" class="max-w-full h-auto rounded-xl" /></a><figcaption>Вход в редактор опубликованного кейса. Снято 12.12.2026; откройте кадр в полном размере.</figcaption></figure>
      <h3>2. Добавьте фразы в поле «Теги»</h3>
      <p>В окне настроек найдите <strong>«Информация о проекте» → «Теги»</strong>. Добавляйте фразы по одной: каждая должна отображаться отдельной плашкой. Например, <code>ui ux</code> — одна фраза с пробелом, а не два тега. Теги проекта задаются в этом поле; хештеги в описании относятся к тексту кейса.</p>
      <p>По <a href="https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags" target="_blank" rel="noopener noreferrer">справке Behance (на английском)</a>, можно добавить до <strong>10 Project Tags</strong>. Если десять мест уже заняты, сначала осознанно выберите, какую фразу заменить. Категории и инструменты находятся в отдельных полях. Подготовьте свои слова в <a href="#tag-list-helper">помощнике списка тегов</a>, затем перенесите в Behance только подходящие вашему проекту фразы.</p>
      <figure><a href="/images/guides/behance-project-tags/ru-project-tags.jpg" target="_blank" rel="noopener noreferrer"><img src="/images/guides/behance-project-tags/ru-project-tags.jpg" alt="Поле «Теги» в настройках Behance: десять плашек, включая многословную фразу ui ux" width="530" height="235" loading="lazy" decoding="async" class="max-w-full h-auto rounded-xl" /></a><figcaption>Поле тегов нашего кейса; название находится отдельно над ним. Снято 12.12.2026; откройте кадр в полном размере.</figcaption></figure>
      <h3>3. Сохраните изменения и проверьте публичный проект</h3>
      <p>Проверьте выбранные слова и настройку видимости проекта. Для публикации правок уже существующего кейса нажмите <strong>«Обновить проект»</strong> внизу окна настроек. У нового проекта шаг публикации может отличаться. После возврата на публичную страницу убедитесь, что нужные теги появились под работой.</p>
      <figure><a href="/images/guides/behance-project-tags/ru-update-project.jpg" target="_blank" rel="noopener noreferrer"><img src="/images/guides/behance-project-tags/ru-update-project.jpg" alt="Кнопка «Обновить проект» для публикации правок существующего кейса Behance" width="275" height="60" loading="lazy" decoding="async" class="max-w-full h-auto rounded-xl" /></a><figcaption>Кнопка сохранения правок опубликованной работы. Снято 12.12.2026; откройте кадр в полном размере.</figcaption></figure>
      <h3>4. Запишите правку и сравните последующие замеры</h3>
      <p>Запишите дату правки и точные фразы в <a href="#rank-check-journal">журнал проверок</a>. Для проверки видимости следуйте <a href="/guides/5-oshibok-v-tegakh-iz-za-kotorykh-kejs-ne-vidyat#visibility">диагностике поиска</a>; смена тегов не гарантирует появления в первых результатах. Для собственного отчёта BeRanked перейдите к <a href="#guide-project-title">форме ссылки на свой проект</a>. Ссылка переносится через регистрацию в кабинет; добавление проекта и запуск проверки требуют вашего действия.</p>
      <h2 id="rule-of-10">Как выбрать до 10 тегов для проекта</h2>
      <p>Behance позволяет добавить до 10 Project Tags. Это верхняя граница, а не требование заполнить все места любыми словами. Используйте только понятия, которые действительно относятся к показанной работе.</p>
      <ol>
        <li><strong>Назовите результат:</strong> логотип, дизайн упаковки, мобильное приложение или 3D-анимация.</li>
        <li><strong>Уточните контекст:</strong> отрасль, аудиторию или тип продукта — например, cosmetics packaging или banking app.</li>
        <li><strong>Добавьте технику или инструмент,</strong> если они важны для проекта и реально использованы.</li>
        <li><strong>Проверьте фразы в поиске Behance:</strong> похожи ли первые проекты на вашу работу? Нерелевантная выдача — повод выбрать более точный вариант.</li>
        <li><strong>Уберите повторы и случайные трендовые слова.</strong> Универсальной пропорции широких и нишевых тегов нет.</li>
      </ol>
      <h3>Как подобрать теги по описанию проекта</h3>
      <p>Откройте <a href="/behance-tag-generator#tg-description">подборщик тегов для Behance</a>. Введите «Айдентика бренда уличной одежды. Логотип» и нажмите «Подобрать теги». Среди шести предложений будут <code>streetwear</code> и <code>logo design</code>.</p>
      <p>Допишите «и лукбук» и повторите подбор. Теперь тегов семь. Слово <code>lookbook</code> появилось потому, что вы упомянули лукбук в описании. А что увидит читатель, который ищет примеры вёрстки?</p>
      <p>Если в кейсе видны сетка и развороты лукбука, оставьте тег. Если вы показали только логотип на мокапе обложки, нажмите на <code>lookbook</code>, чтобы убрать его из списка. Проверьте остальные теги так же и нажмите «Скопировать теги».</p>
      <h2 id="strategy-pyramid">Примеры тегов по направлениям</h2>
      <p>Эти наборы — отправная точка для подбора, а не список популярных запросов или гарантия трафика. Оставляйте только те фразы, которые подходят вашему кейсу.</p>
      <table><thead><tr><th>Проект</th><th>Возможные теги</th><th>Что проверить</th></tr></thead><tbody>
        <tr><td>Айдентика кофейни</td><td>branding, brand identity, logo design, coffee branding, packaging design</td><td>Есть ли в кейсе упаковка и вся система айдентики, а не только логотип?</td></tr>
        <tr><td>Банковское приложение</td><td>ui ux, mobile app, banking app, fintech, interface design</td><td>Описывает ли слово fintech продукт и показаны ли мобильные сценарии?</td></tr>
        <tr><td>Предметный 3D-ролик</td><td>3d animation, product visualization, motion design, cosmetics, blender</td><td>Использован ли Blender? Относится ли продукт к косметике?</td></tr>
      </tbody></table>
      <p>Для расширения списка посмотрите <a href="/tags">каталог тегов по направлениям</a>. Затем <a href="/behance-competitor-analysis">сравните теги похожих проектов на Behance</a>. В учебном примере Linea тег <code>coffee packaging</code> встречается у 2 из 3 работ. Для дизайна пачки кофе фраза подходит. Если вы показываете только вывеску кофейни и меню, пропустите её.</p>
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
      <h2 id="rank-check-journal">Журнал проверок: учебный пример и пустой шаблон</h2>
      <p>Одна строка журнала — одна попытка проверить одну точную фразу для одного проекта. Записывайте дату и время с часовым поясом, проект, фразу без переформулировки, источник проверки, режим поиска, сортировку и фильтры, глубину, позицию или статус, изменения проекта и примечания. Ручной поиск Behance и отчёт BeRanked отмечайте разными источниками; не объединяйте их в один ряд сопоставимых позиций.</p>
      <p><a href="/downloads/behance-rank-check-journal-ru.csv" download="behance-rank-check-journal-ru.csv">Скачать пустой журнал проверок — CSV на русском</a>. В файле только заголовки и одна пустая строка: заполните их своими данными. Кодировка UTF-8, разделитель — точка с запятой; если при открытии всё оказалось в одном столбце, укажите этот разделитель при импорте в Excel или другой табличный редактор. Скачивание не требует регистрации.</p>
      <h3>Как заполнить три строки</h3>
      <p><strong>Все даты, позиции и обстоятельства ниже вымышлены.</strong> Это учебный пример, не результаты нашего проекта, клиента или эксперимента. Даты не задают расписание проверок какого-либо тарифа.</p>
      <p>Постоянные поля примера: проект «Учебная айдентика кофейни»; точная фраза <code>coffee branding</code>; источник — BeRanked; режим — проверка выбранной фразы, без ручной сортировки и фильтров Behance; глубина — первые 100 результатов. При заполнении CSV повторяйте эти поля в каждой строке. Для ручных проверок вместо них запишите свои фактические режим, сортировку, фильтры и состояние входа.</p>
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Учебный журнал трёх проверок одной фразы">
        <p class="mb-3 text-xs sm:hidden">Таблицу можно прокрутить по горизонтали.</p>
        <table class="min-w-[760px] w-full"><caption>Три вымышленные проверки одной фразы при одинаковых условиях</caption><thead><tr><th scope="col">Дата и время</th><th scope="col">Позиция или статус</th><th scope="col">Изменения</th><th scope="col">Примечания</th></tr></thead><tbody>
          <tr><th scope="row">01.12.2026, 10:00<br>UTC+05:00</th><td>38 — успешно</td><td>Исходная проверка; изменений нет</td><td>Сохранены условия и первый результат для сравнения.</td></tr>
          <tr><th scope="row">04.12.2026, 10:00<br>UTC+05:00</th><td>31 — успешно</td><td>Теги, название и обложка не менялись</td><td>Позиция отличается на семь мест. Причина изменения не установлена.</td></tr>
          <tr><th scope="row">07.12.2026, 10:00<br>UTC+05:00</th><td>Ошибка проверки — нового измерения нет</td><td>Изменений нет</td><td>Не записываем ни &gt;100, ни повтор позиции 31 как новый результат.</td></tr>
        </tbody></table>
      </div>
      <p><code>&gt;100</code> записывайте только после успешно завершённой проверки первых 100 результатов, в которых проект не найден. Если поиск просмотрен на меньшую глубину, укажите фактически проверенный диапазон. Для незавершённой проверки оставьте статус «Ещё не проверено» или «В процессе», а для сбоя — «Ошибка»; это не нулевая позиция и не результат &gt;100.</p>
      <p>После ошибки BeRanked может показывать ранее сохранённую успешную позицию. Она относится к дате того успешного скана: не переносите её на дату неудачной попытки. В примере сравнимы только первые две строки; третья остаётся пропуском. Даже при одинаковых условиях и отсутствии правок это наблюдение, а не доказательство причины роста или падения.</p>
      <h2 id="questions">Частые вопросы</h2>
      <h3>Можно ли получить лучшие теги через генератор?</h3><p>Генератор может дать идеи, но не знает содержание и аудиторию каждого проекта. Проверяйте релевантность вручную. BeRanked отслеживает позиции и помогает сравнивать выбранные слова; он не гарантирует попадание в ТОП.</p>
      <h3>Нужно ли менять теги каждый день?</h3><p>Универсального интервала нет. Сначала соберите несколько сопоставимых измерений. Частая замена всех тегов затрудняет оценку результата.</p>
      <h3>Почему новый проект не находится?</h3><p>Проверьте публичность проекта, название, теги и фильтры поиска. Если работа недавно опубликована, повторите поиск позднее. Отдельно прочитайте <a href="/guides/kak-vyvesti-kejs-v-top-poiska-behance">гайд о продвижении кейса</a> и <a href="/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty">чек-лист оформления</a>.</p>
      <h2 id="sources">Официальные источники</h2>
      <ul><li><a href="https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags" target="_blank" rel="noopener noreferrer">Behance: Project Tags и лимит тегов</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204483624-FAQ-I-published-my-project-but-I-can-t-find-my-project-in-Search-Why-not" target="_blank" rel="noopener noreferrer">Behance: почему опубликованный проект может не находиться в поиске</a></li></ul>
    `,

    // EN
    titleEn: "Behance Tags: How to Choose Keywords for Your Project",
    subtitleEn: "On your published project, open Edit Project → Settings → Project Information → Tags. Enter up to 10 phrases, one at a time, then choose Update Project.",
    excerptEn: "Choose up to 10 relevant Behance project tags, compare search results and track changes. Includes example sets without guaranteed ranking claims.",
    categoryLabelEn: "Tags & Keywords",
    tableOfContentsEn: [
      { id: "tag-list-helper", title: "Prepare your tag list" },
      { id: "intro", title: "What Behance search considers" },
      { id: "add-project-tags", title: "Adding project tags: illustrated steps" },
      { id: "rule-of-10", title: "Choosing up to 10 tags" },
      { id: "strategy-pyramid", title: "Example tag sets by discipline" },
      { id: "format-rules", title: "Language and formatting" },
      { id: "checklist", title: "Measuring the outcome" },
      { id: "rank-check-journal", title: "Check journal and blank CSV" },
      { id: "questions", title: "Common questions" },
      { id: "sources", title: "Official sources" },
    ],
    contentHtmlEn: `
      <p>Already have your phrases? <a href="#tag-list-helper">Prepare your list for copying</a>, then check tag relevance using the steps below.</p>
      <p>For a landing page, try “web design, landing page, web design” with comma separation. Cleanup leaves web design and landing page. Send them to the audit and add a title and description. If the title still describes a packaging project, correct it and compare the two checks.</p>
      <h2 id="intro">What Behance search considers</h2>
      <p>Project tags describe your work with short search phrases. Behance documents matching against project titles, Project Tags and Creative Fields. Start with a clear title and appropriate creative field, then choose tags that accurately describe the work.</p>
      <p>Keywords do not guarantee views or enquiries. Search terms, sorting and audience engagement also affect the result. Missing from a broad query such as design does not mean a project is absent from every search.</p>
      <h2 id="add-project-tags">How to add Behance tags: steps on your own project</h2>
      <p>This example uses the browser editor for the published <a href="https://www.behance.net/gallery/255061209/BeRanked-SaaS-Dashboard-UIUX-for-Behance-Search" target="_blank" rel="noopener noreferrer">BeRanked case</a>. Images were captured on December 12, 2026, in the English interface; labels may differ in other languages. We kept our ten tags unchanged for the rank diary: they illustrate the field, not a universal list to copy.</p>
      <h3>1. Open your project editor</h3>
      <p>Sign in to your Behance account, open the relevant project from your profile and choose <strong>Edit Project</strong> below its title. Before changing tags, record the current phrases and latest check result; if there is no measurement yet, note that in your journal. In the editor, open <strong>Settings</strong> on the right, shown by a gear icon. For a new project, see the <a href="https://help.behance.net/hc/en-us/articles/204483684-Guide-Create-Publish-A-Project" target="_blank" rel="noopener noreferrer">Behance publishing guide</a> for the route to settings.</p>
      <figure><a href="/images/guides/behance-project-tags/en-open-editor.jpg" target="_blank" rel="noopener noreferrer"><img src="/images/guides/behance-project-tags/en-open-editor.jpg" alt="Edit Project link below the title of our own BeRanked case" width="740" height="75" loading="lazy" decoding="async" class="max-w-full h-auto rounded-xl" /></a><figcaption>Opening a published project's editor. Captured December 12, 2026; open the full-size image.</figcaption></figure>
      <h3>2. Add phrases to the Tags field</h3>
      <p>Find <strong>Project Information → Tags</strong> in the settings window. Add phrases individually, so each appears as a separate chip. For example, <code>ui ux</code> is one phrase with a space, not two tags. Project tags belong in this field; hashtags in the description are part of the project text.</p>
      <p>The <a href="https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags" target="_blank" rel="noopener noreferrer">Behance guide</a> allows up to <strong>10 Project Tags</strong>. If all ten slots are filled, decide which phrase to replace first. Categories and tools have separate fields. Prepare your words with the <a href="#tag-list-helper">tag-list helper</a>, then transfer only phrases that describe your project.</p>
      <figure><a href="/images/guides/behance-project-tags/en-project-tags.jpg" target="_blank" rel="noopener noreferrer"><img src="/images/guides/behance-project-tags/en-project-tags.jpg" alt="Behance Tags field with ten separate chips, including the multiword phrase ui ux" width="530" height="235" loading="lazy" decoding="async" class="max-w-full h-auto rounded-xl" /></a><figcaption>Our case's tags; its title is a separate field above. Captured December 12, 2026; open the full-size image.</figcaption></figure>
      <h3>3. Save and check the public project</h3>
      <p>Review the phrases and the project's visibility setting. For an already published case, choose <strong>Update Project</strong> at the bottom of the settings window to publish your changes. A new project's publishing step may differ. Back on the public page, check that the intended tags appear below the work.</p>
      <figure><a href="/images/guides/behance-project-tags/en-update-project.jpg" target="_blank" rel="noopener noreferrer"><img src="/images/guides/behance-project-tags/en-update-project.jpg" alt="Update Project button for publishing changes to an existing Behance case" width="275" height="60" loading="lazy" decoding="async" class="max-w-full h-auto rounded-xl" /></a><figcaption>Saving changes to a published project. Captured December 12, 2026; open the full-size image.</figcaption></figure>
      <h3>4. Record the change and compare later measurements</h3>
      <p>Record the change date and exact phrases in the <a href="#rank-check-journal">rank-check journal</a>. Follow the <a href="/guides/5-oshibok-v-tegakh-iz-za-kotorykh-kejs-ne-vidyat#visibility">search diagnostic guide</a> to check visibility; changing tags does not guarantee a place among the first results. For your own BeRanked report, use the <a href="#guide-project-title">project-link form</a>. Your link is carried through registration to the dashboard; adding the project and starting a check require your action.</p>
      <h2 id="rule-of-10">Choosing up to 10 tags</h2>
      <p>You can add up to 10 Project Tags. This is a maximum, not a reason to fill every slot with unrelated words. Describe the deliverable, its industry and any relevant technique or tool.</p>
      <ol><li>Name the actual output: logo, packaging, mobile application or 3D animation.</li><li>Specify its context, such as cosmetics packaging or banking app.</li><li>Add tools only when they were used and help describe the work.</li><li>Search each candidate phrase on Behance. Do the results resemble your project?</li><li>Remove duplicates and unrelated trends. There is no universal broad-to-niche ratio.</li></ol>
      <h3>How to choose tags from a project description</h3>
      <p>Open the <a href="/behance-tag-generator#tg-description">Behance tag generator</a>. Enter “Visual identity for a streetwear brand. Logo” and click “Generate tags”. The six suggestions include <code>streetwear</code> and <code>logo design</code>.</p>
      <p>Add “and lookbook” and generate the tags again. You now have seven. The generator picked up <code>lookbook</code> from your description. What would someone looking for layout examples see in your project?</p>
      <p>Keep the tag if you show the grid and spreads from the lookbook. If you only show the logo on a cover mockup, click <code>lookbook</code> to remove it. Review the other tags the same way, then click “Copy tags”.</p>
      <h2 id="strategy-pyramid">Example tag sets by discipline</h2>
      <p>These are ideas, not measured popular queries or guaranteed traffic sources. Keep only the relevant phrases.</p>
      <table><thead><tr><th>Project</th><th>Possible tags</th><th>Check</th></tr></thead><tbody><tr><td>Coffee shop identity</td><td>branding, brand identity, logo design, coffee branding, packaging design</td><td>Does the project actually include packaging and a wider identity?</td></tr><tr><td>Banking application</td><td>ui ux, mobile app, banking app, fintech, interface design</td><td>Are mobile banking workflows shown?</td></tr><tr><td>Product animation</td><td>3d animation, product visualization, motion design, cosmetics, blender</td><td>Was Blender used, and is the product a cosmetic?</td></tr></tbody></table>
      <p>Use the <a href="/tags">tag catalogue by discipline</a> for more ideas, then <a href="/behance-competitor-analysis">compare tags on similar Behance projects</a>. In the Linea practice example, 2 of 3 projects use <code>coffee packaging</code>. The phrase fits a coffee bag design. Skip it if your case study only shows café signage and a menu.</p>
      <h2 id="format-rules">Language and formatting</h2>
      <p>Use the language of your intended audience. Familiar English terms can be a starting point for an international portfolio; test local-language queries when targeting local clients. There is no basis for claiming that every client searches only in English.</p>
      <p>Readable phrases such as brand identity are clearer than arbitrary concatenations. Enter each phrase as a separate Project Tag and check it in the editor. Hashtags inside the case study text are not a substitute for this field.</p>
      <h2 id="checklist">Measuring the outcome</h2>
      <ol><li>Record your phrases and the publication or edit date.</li><li>Compare the same query, sorting and filters.</li><li>Save a baseline. Add the published project URL to BeRanked and wait for its first scan.</li><li>Change a small group of tags and compare several measurements. A single ranking movement cannot establish causation.</li><li>Consider views and enquiries too. A high rank on a rarely used query does not prove demand.</li></ol>
      <p>In BeRanked, &gt;100 means the project was absent from the first 100 results of that particular check. Scan failures are labelled separately. Rank checks do not measure keyword search volume or automatically edit your Behance tags.</p>
      <h2 id="rank-check-journal">Rank-check journal: worked example and blank template</h2>
      <p>Use one row for one attempt to check one exact phrase for one project. Record the date and time with a time zone, project, unchanged phrase, check source, search mode, sorting and filters, depth, rank or status, project changes and notes. Label manual Behance searches and BeRanked reports as different sources; do not merge them into one comparable rank series.</p>
      <p><a href="/downloads/behance-rank-check-journal-en.csv" download="behance-rank-check-journal-en.csv">Download the blank rank-check journal — English CSV</a>. The file contains only column headings and one empty row for your own data. It uses UTF-8 and a semicolon delimiter; if it opens in one column, select that delimiter when importing it into Excel or another spreadsheet editor. No registration is required to download it.</p>
      <h3>Filling in three rows</h3>
      <p><strong>Every date, position and circumstance below is fictional.</strong> This is a worked example, not results from our project, a client or an experiment. Its dates do not define any plan's checking schedule.</p>
      <p>Keep these example fields constant: project “Practice café identity”; exact phrase <code>coffee branding</code>; source BeRanked; mode a check of the selected phrase, without manual Behance sorting or filters; depth the first 100 results. Repeat those fields in each CSV row. For manual checks, record your actual mode, sorting, filters and sign-in state instead.</p>
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Three illustrative checks of one phrase">
        <p class="mb-3 text-xs sm:hidden">You can scroll this table horizontally.</p>
        <table class="min-w-[760px] w-full"><caption>Three fictional checks of one phrase under the same conditions</caption><thead><tr><th scope="col">Date and time</th><th scope="col">Rank or status</th><th scope="col">Changes</th><th scope="col">Notes</th></tr></thead><tbody>
          <tr><th scope="row">2026-12-01, 10:00<br>UTC+05:00</th><td>38 — successful</td><td>Baseline check; no changes</td><td>Saved the conditions and initial result for comparison.</td></tr>
          <tr><th scope="row">2026-12-04, 10:00<br>UTC+05:00</th><td>31 — successful</td><td>Tags, title and cover unchanged</td><td>A seven-place difference was observed. Its cause is unknown.</td></tr>
          <tr><th scope="row">2026-12-07, 10:00<br>UTC+05:00</th><td>Check failed — no new measurement</td><td>No changes</td><td>Record neither &gt;100 nor a repeated rank 31 as a new result.</td></tr>
        </tbody></table>
      </div>
      <p>Record <code>&gt;100</code> only after a successful check of the first 100 results did not find the project. If you checked less deeply, record the actual range examined. For an unfinished check, keep “Not yet checked” or “In progress”; for a failure, keep “Error”. None of these is rank zero or a &gt;100 result.</p>
      <p>After a failure, BeRanked may still display an earlier successful position. It belongs to that successful scan's date: do not copy it to the failed attempt's date. Only the first two example rows are comparable; the third stays missing. Even with unchanged conditions and no edits, this is an observation, not proof of what caused a rise or fall.</p>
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
    updatedAt: "2026-12-16",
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
      {"id": "golden-hours", "title": "Подготовьте план публикации"},
      {"id": "cover-impact", "title": "Что проверить в обложке"},
      {"id": "timing", "title": "Когда публиковать проект"},
      {"id": "external-traffic", "title": "Как поделиться работой без спама"},
      {"id": "tag-tuning", "title": "Как оценить изменения"},
      {"id": "sources", "title": "Официальные источники"},
    ],
    contentHtml: `
      <h2 id="golden-hours">Подготовьте план публикации</h2>
      <p>Продвижение начинается с понятного проекта: что вы сделали, для кого и какие решения приняли. Подготовьте название, обложку, описание своей роли и теги по содержанию. Оформление можно сверить с <a href="/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty">чек-листом кейса</a>.</p>
      <p>Попробуйте <a href="/behance-title-generator">составить несколько названий для Behance</a>. Прочитайте их без обложки. Сможет ли заказчик понять, что именно вы создали для кофейни — сайт или айдентику? Сохраните выбранный заголовок вместе с датой публикации.</p>
      <p>В <a href="/behance-description-generator">коротком описании проекта</a> уточните, за что отвечали лично вы. Если сайт кофейни ещё не запущен, укажите, что уже можно посмотреть в прототипе, например выбор напитка и времени самовывоза.</p>
      <p>Разделите подготовку, публикацию, внешнее распространение и наблюдение. Для каждого этапа заранее решите, что сделаете и что запишете: иначе изменение обложки, тегов и источника переходов легко смешать в одно событие.</p>
      <p>Перед публикацией проведите <a href="/behance-project-audit">аудит кейса Behance</a>. Если в черновике 12 тегов, три из которых повторяются, после удаления повторов останется девять. Десятый можно не добавлять. Сохраните итоговый список, чтобы потом проверять позиции по тем же запросам.</p>
      <h2 id="cover-impact">Что проверить в обложке</h2>
      <p><a href="/behance-cover-checker">Сравните две обложки для Behance</a> в размере миниатюры. Для кейса кофейни возьмите общий вид сайта и крупный фрагмент меню. Покажите их человеку, который не видел проект. По какой карточке ему проще понять, что вы сделали? Такой тест помогает оценить ясность обложки. По нему нельзя предсказать позицию в поиске.</p>
      <h2 id="timing">Когда публиковать проект</h2>
      <p>Выберите время, когда сможете проверить опубликованную страницу и ответить на вопросы. Универсального лучшего дня и часа для любой аудитории нет. Для собственной проверки записывайте время публикации и источник переходов у сопоставимых проектов; не делайте вывод по одной работе.</p>
      <h2 id="external-traffic">Как поделиться работой без спама</h2>
      <ol><li>Опубликуйте короткий разбор одной задачи в своём профессиональном канале и дайте ссылку на полный кейс.</li><li>В тематическом сообществе сначала прочитайте правила. Покажите полезный фрагмент и задайте конкретный вопрос о работе, если такой формат разрешён.</li><li>Отправляйте ссылку лично тем, с кем уже обсуждали проект или кому обещали показать результат.</li><li>Отвечайте по существу. Не покупайте реакции и не рассылайте одинаковые просьбы о лайках незнакомым людям.</li></ol>
      <p>Переход из сообщества не равен обращению клиента. Отмечайте отдельно просмотры, обсуждения и реальные запросы на работу.</p>
      <h3>Пример заполненного плана</h3>
      <p>Учебная задача: опубликовать кейс банковского приложения. Это план действий, а не история проведённого продвижения или обещание результата.</p>
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Учебный план распространения проекта">
        <p class="mb-3 text-xs sm:hidden">Таблицу можно прокрутить по горизонтали.</p>
        <table class="min-w-[720px] w-full"><caption>Действие и запись для каждого этапа</caption><thead><tr><th scope="col">Этап</th><th scope="col">Конкретное действие</th><th scope="col">Что записать</th></tr></thead><tbody>
          <tr><th scope="row">До публикации</th><td>Показать перевод между счетами, свою роль и мобильные состояния; проверить обложку в превью.</td><td>Исходные название, теги и версия обложки.</td></tr>
          <tr><th scope="row">Публикация</th><td>Открыть готовую ссылку без входа; проверить текст, изображения и контакты.</td><td>URL, время с часовым поясом и найденные ошибки.</td></tr>
          <tr><th scope="row">Внешний разбор</th><td>В разрешённом формате профессиональной площадки объяснить одно решение: например, подтверждение перевода. Дать ссылку на полный кейс.</td><td>Ссылку и дату размещения; доступные данные площадки, отдельно от просмотров кейса.</td></tr>
          <tr><th scope="row">Перед следующей правкой</th><td>Сопоставить завершённые проверки одной фразы; затем выбрать одно объяснимое изменение.</td><td>Наблюдение, источник и условия проверки; что именно изменено и когда.</td></tr>
        </tbody></table>
      </div>
      <p>Если переходов из внешней публикации нет, сначала проверьте доступность ссылки и понятность самого разбора. Если переходы есть, но обращений нет, проверьте соответствие работы задаче клиента и контакты. Ни одно из этих наблюдений само по себе не доказывает ошибку в тегах.</p>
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
      {"id": "golden-hours", "title": "Prepare a publishing plan"},
      {"id": "cover-impact", "title": "Check the project cover"},
      {"id": "timing", "title": "Choose a publishing time"},
      {"id": "external-traffic", "title": "Share without spam"},
      {"id": "tag-tuning", "title": "Evaluate changes"},
      {"id": "sources", "title": "Official sources"},
    ],
    contentHtmlEn: `
      <h2 id="golden-hours">Prepare a publishing plan</h2><p>Explain the work, your role and the decisions you made. Prepare a descriptive title, cover and relevant tags. Use the <a href="/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty">case study checklist</a> before publishing.</p>
      <p><a href="/behance-title-generator">Draft a few Behance project titles</a> and read them without the cover. Can a client tell whether you designed a café website or its visual identity? Record your chosen title with the publication date.</p>
      <p>Use the <a href="/behance-description-generator">short project description</a> to explain your own contribution. If the café website has yet to launch, tell readers what they can try in the prototype, such as choosing a drink and a pickup time.</p>
      <p>Separate preparation, publication, external sharing and observation. Decide what to do and record at each stage so that changes to the cover, tags and referral source do not become one indistinguishable event.</p>
      <p>Run a <a href="/behance-project-audit">Behance project audit</a> before publishing. If your draft has 12 tags and three are duplicates, removing the repeats leaves nine. You can leave the tenth slot empty. Keep the final list so you can check the same search terms later.</p>
      <h2 id="cover-impact">Check the project cover</h2>
      <p>Compare two thumbnails in the <a href="/behance-cover-checker">Behance cover checker</a>. For the café project, try a full website view and a close-up of the menu. Ask someone who has never seen the project which card makes it easier to tell what you designed. This tests clarity. It cannot predict search rankings.</p>
      <h2 id="timing">Choose a publishing time</h2><p>Publish when you can check the page and answer questions. There is no universal best weekday or hour for every audience. Record timing and referral sources across comparable projects before drawing conclusions.</p>
      <h2 id="external-traffic">Share without spam</h2><ol><li>Share one useful design decision with your professional audience and link to the full case study.</li><li>Check community rules before posting. Include context and ask a specific question when feedback posts are allowed.</li><li>Send the link to people who requested it or discussed the project with you.</li><li>Reply thoughtfully. Avoid purchased engagement and unsolicited requests for likes.</li></ol><p>Record project visits, useful discussions and client enquiries separately.</p>
      <h3>A filled publishing plan</h3>
      <p>Illustrative task: publish a banking-app case study. This is an action plan, not a record of a promotion campaign or a promised outcome.</p>
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Illustrative project distribution plan">
        <p class="mb-3 text-xs sm:hidden">You can scroll this table horizontally.</p>
        <table class="min-w-[720px] w-full"><caption>An action and a record for each stage</caption><thead><tr><th scope="col">Stage</th><th scope="col">Specific action</th><th scope="col">What to record</th></tr></thead><tbody>
          <tr><th scope="row">Before publishing</th><td>Show an account-transfer flow, your role and mobile states; inspect the cover at card size.</td><td>Initial title, tags and cover version.</td></tr>
          <tr><th scope="row">Publication</th><td>Open the finished URL while signed out; check text, images and contact details.</td><td>URL, time with timezone, and issues found.</td></tr>
          <tr><th scope="row">External explanation</th><td>Use a professional platform's permitted format to explain one decision, such as transfer confirmation, with a link to the full case.</td><td>Post URL and date; available platform metrics, separate from project views.</td></tr>
          <tr><th scope="row">Before another edit</th><td>Compare completed checks of one phrase, then choose one explainable change.</td><td>The observation, source and check conditions; what changed and when.</td></tr>
        </tbody></table>
      </div>
      <p>If an external post brings no referrals, check its link and the clarity of the explanation first. If referrals arrive without enquiries, review the work's fit and contact details. Neither observation alone establishes a tag problem.</p>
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
    updatedAt: "2026-12-18",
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
      <h3>От симптома к следующему действию</h3>
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Диагностика видимости проекта">
        <p class="mb-3 text-xs sm:hidden">Таблицу можно прокрутить по горизонтали.</p>
        <table class="min-w-[760px] w-full"><caption>Проверяйте причины по очереди</caption><thead><tr><th scope="col">Что наблюдаете</th><th scope="col">Что проверить</th><th scope="col">Как действовать</th></tr></thead><tbody>
          <tr><th scope="row">Ссылка не открывается другим людям</th><td>Опубликован ли нужный проект, какова его видимость, нет ли сообщения об ограничении.</td><td>Сначала разобраться с доступом. Замена тегов не исправляет недоступную страницу.</td></tr>
          <tr><th scope="row">По ссылке доступен, по точному названию не найден</th><td>Точное название, Most Recent, фильтры и настройку видимости.</td><td>Link Only допускает доступ по ссылке, но не участие в поиске; после недавних правок повторить проверку позднее.</td></tr>
          <tr><th scope="row">По названию найден, по широкой фразе не виден</th><td>Соответствие фразы работе и фактически просмотренную глубину.</td><td>Проверить более предметную фразу. Не объявлять весь проект отсутствующим в поиске.</td></tr>
          <tr><th scope="row">В BeRanked ошибка анализа</th><td>Статус и время последнего успешного результата.</td><td>Нового ранга нет; не записывать ошибку как 0 или &gt;100 и не переносить старый ранг на новую дату.</td></tr>
          <tr><th scope="row">Ручной поиск и отчёт различаются</th><td>Источник, запрос, время, сортировку, фильтры и состояние входа.</td><td>Вести источники отдельно. Разные методы не образуют один ряд роста или падения.</td></tr>
        </tbody></table>
      </div>
      <p>Настройки Link Only и Password Protected, исключающие проект из поиска, описаны в <a href="https://help.behance.net/hc/en-us/articles/23707509178011-Guide-Behance-Pro-Features" target="_blank" rel="noopener noreferrer">справке Behance Pro</a>. Для записей используйте <a href="/guides/kak-pravilno-podbirat-tegi-na-behance#rank-check-journal">журнал проверок</a>; заданного срока появления любого проекта в поиске этот чек-лист не обещает.</p>
      <p><strong>Попробуйте на своём кейсе.</strong> Допустим, приложение банка находится по названию, но теряется по запросу <code>design</code>. В <a href="/behance-tag-generator">подборщике тегов</a> опишите один экран, например «Мобильный банк, перевод денег по номеру телефона». Оставьте фразы, которые можно подтвердить по этому экрану. Сначала проверьте одну фразу в поиске и запишите дату, фильтры и глубину просмотра.</p>
      <p>Если слова подходят, а в заголовке видно только название банка, <a href="/behance-project-audit">проверьте кейс перед публикацией</a>. Сравните заголовок с описанием и тегами. Аудит работает с тем, что вы вводите. Видимость проекта в поиске он не измеряет.</p>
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
      <h3>From a symptom to the next action</h3>
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Project visibility diagnosis">
        <p class="mb-3 text-xs sm:hidden">You can scroll this table horizontally.</p>
        <table class="min-w-[760px] w-full"><caption>Check possible causes in order</caption><thead><tr><th scope="col">Observation</th><th scope="col">What to check</th><th scope="col">Next action</th></tr></thead><tbody>
          <tr><th scope="row">Others cannot open the URL</th><td>Whether the intended project is published, its visibility and any restriction message.</td><td>Resolve access first. Changing tags cannot fix an inaccessible page.</td></tr>
          <tr><th scope="row">The link opens, but an exact-title search finds nothing</th><td>Exact title, Most Recent, filters and visibility settings.</td><td>Link Only permits access by URL but excludes search. Repeat later after recent edits.</td></tr>
          <tr><th scope="row">Found by title, missing for a broad phrase</th><td>Phrase relevance and the depth actually inspected.</td><td>Try a more specific phrase. Do not treat this as absence from all search.</td></tr>
          <tr><th scope="row">BeRanked reports an analysis error</th><td>Status and the last successful result's time.</td><td>There is no new rank. Do not record 0 or &gt;100, or move an older rank to the new date.</td></tr>
          <tr><th scope="row">Manual search and the report differ</th><td>Source, query, time, sort, filters and sign-in state.</td><td>Keep sources separate. Different methods do not form one series of gains or losses.</td></tr>
        </tbody></table>
      </div>
      <p>The <a href="https://help.behance.net/hc/en-us/articles/23707509178011-Guide-Behance-Pro-Features" target="_blank" rel="noopener noreferrer">Behance Pro guide</a> explains Link Only and Password Protected settings, which exclude projects from search. Use the <a href="/guides/kak-pravilno-podbirat-tegi-na-behance#rank-check-journal">check journal</a> to keep records; this checklist promises no fixed time for a project to appear in search.</p>
      <p><strong>Try this with your project.</strong> Suppose a banking app appears for its name but is hard to find for <code>design</code>. Describe one screen in the <a href="/behance-tag-generator">tag generator</a>, for example “Mobile banking app, transferring money by phone number”. Keep only phrases the screen supports. Search for one phrase and note the date, filters and how far you looked.</p>
      <p>If the title only names the bank, <a href="/behance-project-audit">run a project audit</a> and compare the title with the description and tags. The audit checks your inputs. It cannot measure search visibility.</p>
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
    updatedAt: "2026-12-18",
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
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Различия поиска, ленты и галерей Behance">
        <p class="mb-3 text-xs sm:hidden">Таблицу можно прокрутить по горизонтали.</p>
        <table class="min-w-[720px] w-full"><caption>Выберите раздел под свою задачу</caption><thead><tr><th scope="col">Раздел</th><th scope="col">Для чего использовать</th><th scope="col">Чего он не устанавливает</th></tr></thead><tbody>
          <tr><th scope="row">Поиск проектов</th><td>Проверить конкретную фразу и отобрать работы с нужной сортировкой и фильтрами.</td><td>Позиция не описывает всю аудиторию и не обязана совпасть при других условиях.</td></tr>
          <tr><th scope="row">For You</th><td>Находить работы через персональную ленту рекомендаций.</td><td>Порядок в ленте не является рангом по выбранному тегу.</td></tr>
          <tr><th scope="row">Кураторские галереи</th><td>Изучать отобранные работы своего направления и способы их подачи.</td><td>Отбор не означает первое место по каждому поисковому запросу.</td></tr>
        </tbody></table>
      </div>
      <p>Например, для разбора айдентики кофейни начните с поиска <code>coffee branding</code> и запишите условия. Если задача — изучить презентацию отобранных работ, переходите к галерее своего направления. Это два разных маршрута: наблюдение в одном не заменяет проверку другого.</p>
      <h2 id="ranking-factors">Что подтверждено о ранжировании</h2><p>В справке Behance для Recommended с поисковым запросом названы релевантность названия и тегов, недавние реакции сообщества и свежесть. Текст внутри проекта не используется для поиска. Полная формула и веса сигналов не раскрываются.</p>
      <p>Это не подтверждает универсальный норматив «8–15% лайков», обязательный Velocity Score или автоматическое повышение позиции за сохранение в Moodboard. Не используйте такие утверждения как инструкцию по гарантированному росту.</p>
      <h2 id="curated-galleries">Как устроен кураторский отбор и можно ли получить ленточку</h2><p>По справке Behance проекты выбирают кураторы; отдельной подачи заявки на отбор нет. Значок featured отмечает такой выбор, а не определённую позицию по каждому тегу.</p>
      <p>Подготовьте работу так, чтобы её было удобно оценить:</p>
      <ol><li>Покажите собственную идею, процесс и качество исполнения, укажите роль соавторов.</li><li>Выберите название и творческое направление, соответствующие содержанию.</li><li>Проверьте публичный доступ, читаемость изображений и рабочие ссылки.</li><li>Изучите несколько отобранных проектов своего направления как примеры подачи, сохраняя собственную структуру и решения.</li></ol><p>Этот список помогает подготовить презентацию; решение остаётся за кураторами. Покупка реакций или использование сервиса мониторинга не даёт обещания ленточки. Подробнее об оформлении — в <a href="/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty">гайде по кейсам</a>.</p>
      <h2 id="measurement">Как проверять гипотезы</h2><p>Перед сравнением запишите запрос, сортировку, фильтры и время. Измените один понятный элемент и соберите несколько последующих измерений. Отмечайте публикации и внешние переходы: одновременные изменения затрудняют объяснение результата.</p>
      <p>Проверка первых 100 результатов по методу BeRanked не является гарантированным снимком ручного Recommended. Для ручной проверки отдельно фиксируйте состояние входа и параметры выдачи. Не смешивайте два источника в один ряд позиций; порядок записи показан в <a href="/guides/kak-pravilno-podbirat-tegi-na-behance#rank-check-journal">журнале проверок</a>.</p>
      <p>Позиция в поиске и переход из него — разные показатели. Чтобы выбрать подходящий источник данных, посмотрите <a href="/guides/statistika-behance-i-pozicii-po-tegam">сравнение статистики Behance Pro и мониторинга позиций по тегам</a>: в нём есть матрица задач и разбор демонстрационного отчёта.</p>
      <p><strong>Как проверить первое впечатление.</strong> Допустим, вы опубликовали серию чайных упаковок под названием «Ocha». В <a href="/behance-title-generator">генераторе названий</a> сравните начало двух вариантов — «Ocha» и «Tea Packaging — Ocha». В каком из них понятен предмет работы, если видны только первые слова?</p>
      <p>Затем <a href="/behance-cover-checker">проверьте кадрирование обложки</a>. Если при обрезке виден только логотип, попробуйте сдвинуть рамку так, чтобы осталось видно и коробку. Сохраните исходный вариант. Если хотите оценить эффект по статистике, меняйте заголовок и обложку в разные дни и отмечайте даты.</p>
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
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Behance search, feed and gallery differences">
        <p class="mb-3 text-xs sm:hidden">You can scroll this table horizontally.</p>
        <table class="min-w-[720px] w-full"><caption>Choose a surface for the task</caption><thead><tr><th scope="col">Surface</th><th scope="col">Use it to</th><th scope="col">What it does not establish</th></tr></thead><tbody>
          <tr><th scope="row">Project search</th><td>Inspect a specific phrase and select work with chosen sorts and filters.</td><td>A position does not describe the whole audience or necessarily match other conditions.</td></tr>
          <tr><th scope="row">For You</th><td>Discover work through a personalized recommendation feed.</td><td>Feed order is not a rank for a chosen tag.</td></tr>
          <tr><th scope="row">Curated galleries</th><td>Study selected work in a discipline and how it is presented.</td><td>Selection does not mean first place for every search query.</td></tr>
        </tbody></table>
      </div>
      <p>For example, start a café-identity comparison with a <code>coffee branding</code> search and record its conditions. To study how selected work is presented, open a relevant gallery instead. These are different routes; observing one does not replace checking the other.</p>
      <h2 id="ranking-factors">Documented ranking information</h2><p>Behance describes relevance of titles and tags, recent community engagement and freshness for Recommended searches. Body text is not searched. The complete formula and signal weights are not public.</p>
      <p>That does not establish a required 8–15% appreciation ratio, a mandatory Velocity Score or an automatic ranking increase from Moodboard saves. Avoid treating those claims as a reliable growth formula.</p>
      <h2 id="curated-galleries">How curation works and how to prepare for a badge</h2><p>Behance curators select featured work; there is no separate submission process. A featured badge records that selection, not a particular position for every query.</p>
      <ol><li>Show original work, your process and execution; credit collaborators accurately.</li><li>Choose an appropriate title and creative field.</li><li>Check public access, image readability and links.</li><li>Study featured work in your discipline for presentation ideas without copying it.</li></ol><p>These are preparation steps, not a promise of selection. Purchased engagement or a monitoring service cannot guarantee a badge. See the <a href="/guides/kak-oformit-kejs-chtoby-ego-zametili-klienty">presentation guide</a>.</p>
      <h2 id="measurement">Test hypotheses consistently</h2><p>Save your query, sort, filters and time. Change one identifiable element and collect several later measurements. Record other promotion activity that may affect the outcome.</p>
      <p>A first-100 check using BeRanked's method is not a guaranteed reproduction of manual Recommended results. Record sign-in state and result settings separately for manual checks. Do not mix the two sources into one position series; see the <a href="/guides/kak-pravilno-podbirat-tegi-na-behance#rank-check-journal">check journal</a> for a recording example.</p>
      <p>A search position and a click from search measure different things. Use the <a href="/guides/statistika-behance-i-pozicii-po-tegam">Behance Pro statistics and tag ranking comparison</a> to choose a data source, with a task matrix and an annotated demo report.</p>
      <p><strong>Check the first impression.</strong> Imagine a tea packaging series called “Ocha”. In the <a href="/behance-title-generator">title generator</a>, compare the opening words of “Ocha” and “Tea Packaging — Ocha”. Which one tells a reader what you designed if only the first words are visible?</p>
      <p>Then <a href="/behance-cover-checker">preview the cover crop</a>. If only the logo remains visible, move the frame until the box is also in view. Keep the original. To study the effect, change the title and cover on different days and log both dates.</p>
      <p>BeRanked measures positions within the first 100 checked results, not an internal algorithm score. Ranking movement alone does not prove a hidden penalty. For missing work, use the <a href="/guides/5-oshibok-v-tegakh-iz-za-kotorykh-kejs-ne-vidyat">search checklist</a>.</p><h2 id="sources">Official sources</h2><ul><li><a href="https://help.behance.net/hc/en-us/articles/204483624-FAQ-I-published-my-project-but-I-can-t-find-my-project-in-Search-Why-not" target="_blank" rel="noopener noreferrer">Behance: search behaviour</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204483974-Guide-Featured-Projects" target="_blank" rel="noopener noreferrer">Behance: featured projects</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204484044-Guide-Discover-Creative-Work-on-Behance" target="_blank" rel="noopener noreferrer">Behance: discovery surfaces</a></li></ul>
    `,
  },
  {
    slug: "kak-oformit-kejs-chtoby-ego-zametili-klienty",
    category: "sales",
    readTime: "7 мин",
    readTimeEn: "7 min",
    publishedAt: "2026-08-26",
    updatedAt: "2026-12-17",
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
      { id: "beranked-case-example", title: "Реальный пример: как собран кейс BeRanked" },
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
      <p>Откройте <a href="/behance-title-generator">генератор названий для Behance</a>. Введите «Alba», «Дизайн сайта», «Кофейня» и «заказ навынос». Сравните «Alba — дизайн сайта кофейни» и «Дизайн сайта кофейни — заказ навынос». В первом заголовке заметнее бренд, во втором — сценарий заказа. Если в макетах есть только меню, оставьте первый вариант. Выбранный заголовок можно отредактировать и перенести в подборщик тегов.</p>
      <p>Как описать этот проект для заказчика? В <a href="/behance-description-generator">генераторе описания проекта для Behance</a> укажите задачу, свою роль и одно решение. Проверьте, что это решение видно на макетах.</p>
      <p>«Alba — концепт сайта кофейни. Я спроектировала заказ напитка к выбранному времени. Чтобы покупатель мог проверить заказ перед оплатой, я собрала состав, цену и время выдачи на одном экране».</p>
      <p>Попробуйте сформулировать подпись к каждому экрану: «Что здесь показано и почему это важно для задачи?». Если ответ повторяется, часть изображений можно убрать.</p>
      <h3 id="beranked-case-example">Реальный пример: как собран кейс BeRanked</h3>
      <p>Посмотрите <a href="https://www.behance.net/gallery/255061209/BeRanked-SaaS-Dashboard-UIUX-for-Behance-Search" target="_blank" rel="noopener noreferrer">кейс дизайна BeRanked на Behance</a>: семь панелей собраны в три изображения шириной 1400 px. Четыре отдельных текстовых блока редактора объясняют задачу, решения интерфейса и границы измерений, а завершающий блок ведёт на демо. Это проверяемый пример сборки презентации, а не исследование влияния оформления на просмотры.</p>
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Структура опубликованного кейса BeRanked">
        <p class="mb-3 text-xs sm:hidden">Таблицу можно прокрутить по горизонтали.</p>
        <table class="min-w-[720px] w-full"><caption>Три изображения из нашего проекта</caption><thead><tr><th scope="col">Часть</th><th scope="col">Размер</th><th scope="col">Что объясняют панели</th></tr></thead><tbody>
          <tr><th scope="row">1: панели 1–3</th><td>1400 × 3800 px</td><td>Продукт, сохранение ссылки при регистрации и явное добавление проекта.</td></tr>
          <tr><th scope="row">2: панели 4–5</th><td>1400 × 2700 px</td><td>Состояния результата, история и мобильная версия интерфейса.</td></tr>
          <tr><th scope="row">3: панели 6–7</th><td>1400 × 3070 px</td><td>Первый реальный замер фиксированных десяти фраз и локальный помощник списка тегов.</td></tr>
        </tbody></table>
      </div>
      <p>Разбиение следует темам: очередная часть начинает следующий этап истории. Эти высоты — параметры наших файлов, а не рекомендация Behance или обязательный размер чужого кейса. Данные на экранах демо явно учебные. Отдельно подписан реальный замер от 12 декабря 2026 года: кейс не найден в ответах по всем десяти фразам при лимите 100 проектов. Это исходная точка сравнения, а не точная позиция за пределами выборки или доказательство роста. В кейсе нет собственных измерений Behance Pro. Для своего проекта выберите разбиение по содержанию и проверьте чтение на телефоне.</p>
      <h2 id="cover">Обложка Behance: размер и композиция</h2>
      <p>По <a href="https://help.behance.net/hc/en-us/articles/360033998134-Guide-Cover-Images" target="_blank" rel="noopener noreferrer">официальной справке Behance об обложках</a>, исходник должен быть не меньше <strong>808 × 632 px</strong>. Это минимальный размер загрузки, а не обязательный размер всех изображений кейса. Кадрирование настраивается в редакторе Behance.</p>
      <p><a href="/behance-cover-checker">Проверьте кадрирование обложки</a> до публикации. Без дополнительного увеличения в кадр помещается примерно 72% ширины изображения 16:9 или 78% высоты квадратного изображения. Посмотрите на <a href="https://help.behance.net/hc/en-us/articles/204483484-Guide-Cover-Image-Project-Title" target="_blank" rel="noopener noreferrer">миниатюру 202 × 158 px</a>. Если название кофейни пропало за краем, сдвиньте его ближе к центру в макете и сравните оба варианта.</p>
      <ul>
        <li>Выберите один понятный объект или сильный фрагмент работы вместо коллажа из мелких деталей.</li>
        <li>Проверьте, читается ли композиция в маленьком превью. Если нужен текст, оставьте короткую подпись.</li>
        <li>Не располагайте важные детали вплотную к краям; проверьте фактический кроп перед сохранением.</li>
        <li>Обложка должна соответствовать содержанию проекта. Красивый, но посторонний кадр создаёт неверное ожидание.</li>
      </ul>
      <p>Закройте обложку и прочитайте первые слова названия. Для вымышленной школы «Такт» <a href="/behance-title-generator">генератор названий</a> предлагает «Такт — дизайн сайта · Запись на уроки музыки». По началу «Такт — дизайн сайта» понятно, что сделал дизайнер. А что может сделать ученик?</p>
      <p>Перепишите заголовок вручную. Например, <strong>«Запись на уроки музыки — сайт школы „Такт“»</strong>. Сравните оба варианта в узкой карточке. В каком из них сразу видно, на что можно записаться?</p>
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
      <p>Для публикации на Behance нужны название, обложка и творческое направление. Можно добавить до десяти тегов или оставить поле пустым. Для <a href="/behance-project-audit">аудита кейса перед публикацией</a> укажите данные проекта и выберите обложку. Инструмент проверяет только данные из формы. Сам кейс откройте на телефоне и пройдитесь по списку.</p>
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
      { id: "beranked-case-example", title: "Real example: assembling the BeRanked case" },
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
      <p>Open the <a href="/behance-title-generator">Behance project title generator</a>. Enter “Alba”, “Website Design”, “Coffee Shop” and “Takeaway Orders”. Compare “Alba — Coffee Shop Website Design” with “Coffee Shop Website Design — Takeaway Orders”. The first leads with the brand. The second highlights the ordering flow. If the screens only show a menu, use the first. You can edit the title and use it to pick tags.</p>
      <p>What would a client want to know about Alba? Enter the brief, your role and one design decision in the <a href="/behance-description-generator">Behance project description generator</a>. Make sure the screens show that decision.</p>
      <p>“Alba is a café website concept. I designed a way to order a drink for a specific time. To help customers review the order before paying, I put the ingredients, price and pickup time on one screen.”</p>
      <p>For each screen, answer: “What does this show, and why does it matter to the brief?” Repeated answers can reveal images you do not need.</p>
      <h3 id="beranked-case-example">Real example: assembling the BeRanked case</h3>
      <p>Explore the <a href="https://www.behance.net/gallery/255061209/BeRanked-SaaS-Dashboard-UIUX-for-Behance-Search" target="_blank" rel="noopener noreferrer">BeRanked design case on Behance</a>: seven panels form three images, each 1400 px wide. Four separate editor text blocks explain the brief, interface decisions and measurement limits, then close with a demo link. This is a verifiable presentation example, not a study of design's effect on views.</p>
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Published BeRanked case structure">
        <p class="mb-3 text-xs sm:hidden">You can scroll this table horizontally.</p>
        <table class="min-w-[720px] w-full"><caption>Three images from our project</caption><thead><tr><th scope="col">Part</th><th scope="col">Dimensions</th><th scope="col">What the panels explain</th></tr></thead><tbody>
          <tr><th scope="row">1: panels 1–3</th><td>1400 × 3800 px</td><td>The product, preserving a project link through registration, and explicitly adding it.</td></tr>
          <tr><th scope="row">2: panels 4–5</th><td>1400 × 2700 px</td><td>Result states, history and the mobile interface.</td></tr>
          <tr><th scope="row">3: panels 6–7</th><td>1400 × 3070 px</td><td>The first real baseline for the fixed ten phrases and the local tag-list helper.</td></tr>
        </tbody></table>
      </div>
      <p>The split follows topics, with each part opening the next stage of the story. These heights describe our files; they are not Behance recommendations or mandatory sizes. Demo screens are explicitly illustrative. A separately labelled real baseline from December 12, 2026 found the case absent from the returned results for all ten phrases with a request limit of 100 projects. This is a starting observation, not an exact position beyond the returned window or proof of growth. The case contains no first-hand Behance Pro measurements. Divide your own case by its content and check phone readability.</p>
      <h2 id="cover">Behance cover size and composition</h2>
      <p>The <a href="https://help.behance.net/hc/en-us/articles/360033998134-Guide-Cover-Images" target="_blank" rel="noopener noreferrer">official cover guide</a> specifies a minimum upload of <strong>808 × 632 px</strong>. This is a cover minimum, not the size for every project image. Check the crop in the Behance editor.</p>
      <p><a href="/behance-cover-checker">Preview the cover crop</a> before publishing. Without extra zoom, the frame shows about 72% of the width of a 16:9 image or 78% of the height of a square image. Check the <a href="https://help.behance.net/hc/en-us/articles/204483484-Guide-Cover-Image-Project-Title" target="_blank" rel="noopener noreferrer">202 × 158 px thumbnail</a>. If the café name gets cut off, move it closer to the centre in your layout and compare both versions.</p>
      <ul><li>Use one clear subject rather than many tiny details.</li><li>Review the cover at thumbnail size; keep any text short.</li><li>Keep important details away from crop boundaries.</li><li>Make the cover representative of the actual work.</li></ul>
      <p>Hide the cover and read the first few words. For a fictional pottery studio, the <a href="/behance-title-generator">title generator</a> suggests “Kiln — Website Design · Pottery Class Booking”. “Kiln — Website Design” tells you what the designer made. What can a visitor do?</p>
      <p>Try a manual edit. <strong>“Book a Pottery Class — Kiln Studio Website”</strong>. Compare both versions in the narrow card preview. Which one makes the booking task clear at a glance?</p>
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
      <p>Behance requires a title, cover and creative field. You can add up to ten optional tags. Enter your details and select a cover in the <a href="/behance-project-audit">Behance project audit</a>. It checks only the information you supply. Open the full case study on your phone to review the points below.</p>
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
    updatedAt: "2026-12-16",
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
      <p>Выберите от одной до трёх работ с такой же задачей. Для <a href="/behance-competitor-analysis">анализа конкурентов на Behance</a> вручную укажите названия, направления и теги каждой работы. Добавьте ссылку и дату наблюдения, чтобы позже вернуться к источнику и проверить, что изменилось.</p>
      <p>Сравните результаты и выберите одну правку, которую сможете проверить на своём проекте. Например, если на макетах есть и вывеска, и упаковка, уточните в названии, что вы разработали айдентику кофейни. Запишите исходный заголовок и дату изменения.</p>
      <h2 id="comparison">Соберите таблицу наблюдений</h2><p>Для каждого проекта запишите ссылку, тип работы, видимые теги и причину, по которой фраза подходит вашему кейсу. Отдельно помечайте догадки: неизвестное число запросов нельзя заменять предположением о высоком спросе.</p>
      <h3>Пример полного отбора кандидатов</h3>
      <p>Учебная задача: у нас логотип кофейни, меню и графика стакана, показанные на статичных мокапах. Условный проект A содержит айдентику и меню, B — упаковку кофе и 3D-ролик. Это вымышленные материалы для объяснения метода, а не проведённое исследование двух реальных проектов.</p>
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Учебный отбор кандидатов в теги">
        <p class="mb-3 text-xs sm:hidden">Таблицу можно прокрутить по горизонтали.</p>
        <table class="min-w-[760px] w-full"><caption>Фраза из примера → проверка своей работы → решение</caption><thead><tr><th scope="col">Кандидат</th><th scope="col">Где замечен в примере</th><th scope="col">Что есть у нас</th><th scope="col">Решение</th></tr></thead><tbody>
          <tr><th scope="row"><code>coffee branding</code></th><td>A и B: проекты о кофе.</td><td>Айдентика кофейни.</td><td>Оставить кандидатом и проверить содержание выдачи.</td></tr>
          <tr><th scope="row"><code>menu design</code></th><td>A: показано меню.</td><td>Наше разработанное меню.</td><td>Оставить: носитель подтверждён.</td></tr>
          <tr><th scope="row"><code>packaging design</code></th><td>B: разработана упаковка.</td><td>Наша графика стакана.</td><td>Оставить, если эта часть работы показана в кейсе.</td></tr>
          <tr><th scope="row"><code>3d animation</code></th><td>B: есть анимационный ролик.</td><td>Только статичные мокапы.</td><td>Исключить: чужой результат не описывает наш.</td></tr>
        </tbody></table>
      </div>
      <p>Получился короткий набор для дальнейшей проверки: <code>coffee branding</code>, <code>menu design</code>, <code>packaging design</code>. Не дополняйте его до десяти случайными словами. В реальном разборе вместо A и B сохраните ссылки, дату и видимые фразы точно как на странице; свою интерпретацию запишите отдельно. Затем откройте поиск по каждому кандидату: если результаты относятся к другой задаче, уточните формулировку.</p>
      <p>Совпадение тегов у нескольких работ не устанавливает популярность запроса и не доказывает, что именно эти слова привели проекты наверх. Предметные сценарии для сравнения есть в подборках <a href="/tags/branding-identity">брендинга</a> и <a href="/tags/packaging-label">упаковки</a>.</p>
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
      <h2 id="find-gaps">Choose comparable projects</h2><p>Start with what you designed, such as a coffee shop identity with packaging. Find one to three projects with a similar brief. Save the search query and filters so you can repeat the search later.</p>
      <p>Use the <a href="/behance-competitor-analysis">Behance competitor analysis tool</a> to enter the links, observation dates, titles, creative fields and tags manually. The links help you revisit your sources. The tool compares the details you enter.</p>
      <p>Choose one change you can test. If the project includes both signage and packaging, try a title that names the café identity you developed. Record the original title and the date of the change.</p>
      <h2 id="comparison">Build an observation table</h2><p>Record the URL, deliverable, visible tags and why each phrase fits your work. Keep assumptions separate from observations.</p>
      <h3>A complete candidate-selection example</h3>
      <p>Illustrative task: our work includes a café logo, menu and cup graphics on still mockups. Fictional project A contains an identity and menu; B contains coffee packaging and a 3D animation. These invented materials explain the method; they are not research into two real projects.</p>
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Illustrative tag candidate selection">
        <p class="mb-3 text-xs sm:hidden">You can scroll this table horizontally.</p>
        <table class="min-w-[760px] w-full"><caption>Example phrase → review our work → decision</caption><thead><tr><th scope="col">Candidate</th><th scope="col">Observed in the example</th><th scope="col">Our work</th><th scope="col">Decision</th></tr></thead><tbody>
          <tr><th scope="row"><code>coffee branding</code></th><td>A and B: coffee-related projects.</td><td>A café identity.</td><td>Keep as a candidate and inspect the search results.</td></tr>
          <tr><th scope="row"><code>menu design</code></th><td>A: a menu is shown.</td><td>A menu we designed.</td><td>Keep: the deliverable is supported.</td></tr>
          <tr><th scope="row"><code>packaging design</code></th><td>B: packaging was designed.</td><td>Our cup graphics.</td><td>Keep if that part of the work is shown in the case.</td></tr>
          <tr><th scope="row"><code>3d animation</code></th><td>B: an animated piece.</td><td>Still mockups only.</td><td>Exclude: their deliverable does not describe ours.</td></tr>
        </tbody></table>
      </div>
      <p>This leaves a short set to inspect: <code>coffee branding</code>, <code>menu design</code> and <code>packaging design</code>. Do not fill ten slots with unrelated words. In a real review, replace A and B with URLs, the date and phrases exactly as shown; record your interpretation separately. Search each candidate next and refine its wording if results belong to a different task.</p>
      <p>Shared tags do not establish query popularity or prove that those words caused the projects' positions. The <a href="/tags/branding-identity">branding</a> and <a href="/tags/packaging-label">packaging</a> collections provide subject-specific scenarios to compare.</p>
      <h2 id="rising-tags">Check relevance before trends</h2><p>Search each candidate and inspect whether the results match your intended work. Explore the <a href="/tags">tag catalogue</a> for more wording ideas.</p>
      <p>Spatial ui or bento grid only fits work that actually uses those ideas. A new term does not establish growing demand or low competition. BeRanked does not measure query volume or provide a Rising Tags score.</p>
      <h2 id="measurement">Measure your own results</h2><ol><li>Choose relevant phrases using the <a href="/guides/kak-pravilno-podbirat-tegi-na-behance">tag guide</a>.</li><li>Save the initial set and completed rank checks.</li><li>Make an identifiable change and record its date.</li><li>Compare several later measurements under the same conditions, recording views and enquiries separately.</li></ol><p>Do not copy project descriptions or add unrelated brands. A high position for one phrase does not establish an untapped commercial niche.</p><h2 id="sources">Official sources</h2><ul><li><a href="https://help.behance.net/hc/en-us/articles/204483864-Guide-Search-Filter-Creative-Work" target="_blank" rel="noopener noreferrer">Behance: searching similar work</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags" target="_blank" rel="noopener noreferrer">Behance: project tags</a></li></ul>
    `,
  },
  {
    slug: "statistika-behance-i-pozicii-po-tegam",
    category: "algorithms",
    readTime: "9 мин",
    readTimeEn: "8 min",
    publishedAt: "2026-12-08",
    updatedAt: "2026-12-18",
    author: {
      name: "Влад Харин",
      nameEn: "Vlad Kharin",
      role: "Founder BeRanked & Lead Product Designer",
      roleEn: "Founder BeRanked & Lead Product Designer",
      avatar: "👨‍💻",
    },
    keywords: ["статистика behance", "аналитика behance pro", "позиции проекта behance", "мониторинг тегов behance"],
    keywordsEn: ["behance statistics", "behance pro analytics", "behance project ranking", "behance tag rank tracking"],
    title: "Статистика Behance Pro и позиции по тегам: что измерять и где смотреть",
    subtitle: "Матрица задач, границы показателей и разбор отчёта BeRanked без смешения кликов и позиций",
    excerpt: "Что показывают поисковые фразы и источники просмотров в Behance Pro, а что — проверка позиций BeRanked. Матрица метрик и подписанный разбор демо.",
    categoryLabel: "Алгоритмы платформы",
    tableOfContents: [
      { id: "different-questions", title: "Просмотр, переход и позиция" },
      { id: "pro-statistics", title: "Где смотреть статистику Behance Pro" },
      { id: "measurement-matrix", title: "Матрица задач и источников" },
      { id: "real-rank-diary", title: "Реальные замеры нашего кейса" },
      { id: "demo-example", title: "Как прочитать демонстрационный отчёт" },
      { id: "measurement-method", title: "Как сравнивать свои проверки" },
      { id: "plans-and-start", title: "Тарифы и первый собственный скан" },
      { id: "sources", title: "Источники и дата проверки" },
    ],
    contentHtml: `
      <h2 id="different-questions">Просмотр, переход и позиция отвечают на разные вопросы</h2>
      <p>Проект может получать просмотры и при этом не находиться в первых 100 результатах по конкретной фразе. Это не противоречие: просмотр мог прийти из другого запроса или другого раздела. А высокая позиция по одной фразе сама по себе не показывает, сколько людей её вводят.</p>
      <p>Начните с вопроса, который хотите решить: откуда уже пришли просмотры или где проект находится по выбранным словам? Статистика Behance Pro и мониторинг BeRanked помогают рассмотреть разные стороны этой задачи. BeRanked не заменяет Pro и не получает его закрытую статистику.</p>
      <h2 id="pro-statistics">Где смотреть статистику Behance Pro</h2>
      <p>По <a href="https://help.behance.net/hc/en-us/articles/23707509178011-Guide-Behance-Pro-Features" target="_blank" rel="noopener noreferrer">официальной справке Behance Pro</a>, раздел <strong>Pro Stats</strong> открывается из профиля. В нём доступны источники просмотров внутри и вне Behance и <strong>Search terms</strong> — поисковые фразы Behance, после которых люди кликали на проекты. Эти данные начинают собираться с подключением Pro; периода до подписки в них нет.</p>
      <p>Здесь мы описываем документированные функции, а не результаты собственного теста Pro. Интерфейс Pro и его показатели в демонстрации BeRanked не воспроизводятся.</p>
      <h2 id="measurement-matrix">Матрица: вопрос → показатель → источник → ограничение</h2>
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Сравнение задач и источников аналитики">
        <p class="mb-3 text-xs sm:hidden">Таблицу можно прокрутить по горизонтали.</p>
        <table class="min-w-[720px] w-full"><caption>Как выбрать источник данных для своего вопроса</caption><thead><tr><th scope="col">Вопрос</th><th scope="col">Показатель</th><th scope="col">Где смотреть</th><th scope="col">Граница вывода</th></tr></thead><tbody>
          <tr><th scope="row">Откуда пришли просмотры?</th><td>Источники просмотров</td><td>Behance Pro Stats</td><td>Источник перехода не сообщает позицию по каждой интересующей фразе.</td></tr>
          <tr><th scope="row">Какие запросы уже дали клики?</th><td>Search terms</td><td>Behance Pro Stats</td><td>Это запросы с переходами, а не список всех фраз, по которым вы хотите наблюдать проект.</td></tr>
          <tr><th scope="row">Где мой проект по выбранной фразе?</th><td>Позиция в проверяемой выдаче</td><td>Завершённый скан BeRanked</td><td>Проверяются первые 100 результатов; частотность запроса и количество клиентов не измеряются.</td></tr>
          <tr><th scope="row">Изменился ли наблюдаемый ранг?</th><td>Сохранённые позиции и история</td><td>Отчёт и графики BeRanked</td><td>Нужны несколько сопоставимых проверок. Разница рангов не доказывает причину изменения.</td></tr>
          <tr><th scope="row">Проверка вообще завершилась?</th><td>Статус анализа, ошибка и время успешного скана</td><td>Карточка проекта BeRanked</td><td>Ошибка не является новым значением &gt;100; прежний успешный результат мог сохраниться.</td></tr>
          <tr><th scope="row">Привела ли работа к заказу?</th><td>Реальное обращение и его источник</td><td>Собственный учёт обращений</td><td>Ни позиция, ни просмотр сами по себе не подтверждают заказ.</td></tr>
        </tbody></table>
      </div>
      <h2 id="real-rank-diary">Реальное наблюдение: BeRanked, 12 декабря 2026</h2>
      <p>Покажем, как выглядит запись без найденной позиции, на <a href="https://www.behance.net/gallery/255061209/BeRanked-SaaS-Dashboard-UIUX-for-Behance-Search" target="_blank" rel="noopener noreferrer">собственном кейсе BeRanked</a>. Работа впервые опубликована на Behance 31 августа 2026 года. Это реальные завершённые проверки, отделённые от <a href="#demo-example">учебного разбора демо ниже</a>.</p>
      <p>Для проверки взяли фразы из десяти тегов кейса. Во всех трёх замерах набор оставался прежним; в списке фразы приведены к записи, используемой при замере. Каждая строка — одна фраза, включая <code>ui ux</code>:</p>
      <ul><li><code>ui ux</code></li><li><code>dashboard</code></li><li><code>web app</code></li><li><code>data visualization</code></li><li><code>interaction design</code></li><li><code>product design</code></li><li><code>saas</code></li><li><code>web design</code></li><li><code>behance</code></li><li><code>portfolio analytics</code></li></ul>
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Реальные проверки кейса BeRanked 12 декабря 2026 года">
        <p class="mb-3 text-xs sm:hidden">Таблицу можно прокрутить по горизонтали.</p>
        <table class="min-w-[720px] w-full"><caption>12 декабря 2026: время завершения по Екатеринбургу, UTC+5</caption><thead><tr><th scope="col">Замер</th><th scope="col">Версия кейса</th><th scope="col">Проверки без ошибок</th><th scope="col">Присутствие в проверенной выдаче</th></tr></thead><tbody>
          <tr><th scope="row"><time datetime="2026-12-12T00:58:30+05:00">00:58:30</time></th><td>До обновления оформления</td><td>10 из 10</td><td>Не найден ни по одной из десяти фраз</td></tr>
          <tr><th scope="row"><time datetime="2026-12-12T14:06:12+05:00">14:06:12</time></th><td>После обновления оформления</td><td>10 из 10</td><td>Не найден ни по одной из десяти фраз</td></tr>
          <tr><th scope="row"><time datetime="2026-12-12T19:41:01+05:00">19:41:01</time></th><td>После обновления оформления</td><td>10 из 10</td><td>Не найден ни по одной из десяти фраз</td></tr>
        </tbody></table>
      </div>
      <p><strong>Как получены данные.</strong> Запросы публичной выдачи проектов отправлялись с сервера BeRanked без входа в аккаунт Behance, с одинаковыми параметрами и без явно заданной сортировки. Запрос ограничен 100 результатами; фактическое число вернувшихся элементов по каждой фразе в этих записях не сохранено. Поэтому «не найден» здесь означает отсутствие среди проверенных элементов, а не точное место 101 или отсутствие работы во всём поиске Behance. Числовую разницу рангов мы не вычисляем.</p>
      <p>Ручные проверки в интерфейсе Behance и поиск по названию бренда не включены в эту серию. Сеть и регион каждой точки не зафиксированы, их постоянство и отсутствие влияния персонализации не подтверждены.</p>
      <p>Обновлённые название, обложка и содержание кейса подтверждены на публичной странице в 13:53 UTC+5; теги Behance оставлены прежними. Первая строка относится к предыдущей версии работы, поэтому условия сравнения не полностью одинаковы. После второй проверки также добавлялись внешние ссылки на кейс.</p>
      <p><strong>Что следует из наблюдения.</strong> За один день три серии без ошибок не зафиксировали присутствие кейса по этим фразам. Они не показывают устойчивый тренд, причину отсутствия или отдельный эффект обложки, названия и ссылок. Для следующего замера нужно сохранить способ проверки и записать сопутствующие изменения. Хронология действий подробнее разобрана в <a href="https://dsgners.ru/vladkharin/561305-dnevnik-vidimosti-keysa-behance-chto-pokazali-proverki" target="_blank" rel="noopener noreferrer">полном дневнике на Dsgners</a>.</p>
      <p>Для собственного наблюдения фиксируйте время, версию кейса, набор фраз, ошибки, присутствие и сопутствующие изменения. Начать можно с <a href="/guides/kak-pravilno-podbirat-tegi-na-behance#rank-check-journal">пустого CSV-журнала проверок</a>.</p>
      <h2 id="demo-example">Разбираем три строки существующего демо</h2>
      <p><strong>Это демонстрационные данные, не измерения.</strong> В <a href="/demo">интерактивном демо BeRanked</a> задан фиксированный набор из <strong>14 тегов</strong>. Числа и графики иллюстрируют интерфейс: они не подтверждают текущие позиции реального проекта, рост просмотров или эффект смены тегов. Обновляющееся время открытия демо не является временем реального скана.</p>
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Пояснения к фиксированным данным демо">
        <p class="mb-3 text-xs sm:hidden">Таблицу можно прокрутить по горизонтали.</p>
        <table class="min-w-[720px] w-full"><caption>Учебное чтение фиксированных строк, а не результаты проверки</caption><thead><tr><th scope="col">Фраза в демо</th><th scope="col">Заданные значения</th><th scope="col">Как читать обозначение в своём отчёте</th></tr></thead><tbody>
          <tr><th scope="row"><code>ui ux</code></th><td>Сейчас 2, прежде 5</td><td>В реальном завершённом скане это означало бы позицию №2; разница с предыдущим значением — улучшение на три места, без доказательства причины.</td></tr>
          <tr><th scope="row"><code>animation</code></th><td>Сейчас &gt;100, прежде 45</td><td>Обозначение &gt;100 означает, что проект не найден в первых 100 результатах конкретной проверки. Оно не означает, что проекта нигде нет.</td></tr>
          <tr><th scope="row"><code>typography</code></th><td>Нет измерения</td><td>Пустое значение не является нулевой позицией, результатом &gt;100 или доказанной ошибкой. Сначала проверьте состояние анализа.</td></tr>
        </tbody></table>
      </div>
      <p>14 наблюдаемых фраз в демо — не инструкция вписать 14 Project Tags в Behance. У поля Behance свой <a href="https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags" target="_blank" rel="noopener noreferrer">лимит до 10 тегов</a>; набор фраз для мониторинга может включать выбранные дополнительные запросы.</p>
      <h2 id="measurement-method">Как сравнивать свои проверки</h2>
      <ol>
        <li><strong>Выберите публичный проект и релевантные фразы.</strong> BeRanked наблюдает выбранные активные теги и явно добавленные запросы. Он не меняет теги на Behance.</li>
        <li><strong>Дождитесь успешного скана.</strong> Зафиксируйте точную фразу, источник и дату результата. Сравнивайте завершённые проверки одного метода; устройство ручного поиска разобрано в <a href="/guides/algoritmy-poiska-i-rekomendatsij-behance">отдельном гайде</a>.</li>
        <li><strong>Сохраните журнал изменений.</strong> Возьмите <a href="/guides/kak-pravilno-podbirat-tegi-na-behance#rank-check-journal">пустой CSV и учебный пример журнала проверок</a>. Отдельно запишите редактирование названия, тегов, обложки и внешнее распространение. Если менялось всё сразу, нельзя уверенно приписать результат одному тегу.</li>
        <li><strong>Сравните несколько завершённых проверок.</strong> Пропуск или технический сбой оставьте пропуском. Высокую позицию оцените вместе с доступными просмотрами, переходами и реальными обращениями, не подменяя один показатель другим.</li>
      </ol>
      <p><strong>Ручной поиск и BeRanked — два отдельных источника.</strong> Сервис фиксирует положение проекта среди первых 100 результатов, полученных по методу BeRanked для выбранной фразы. Это не гарантия совпадения с ручным Recommended у любого посетителя. Переход между источниками сам по себе не означает изменение ранга.</p>
      <ul><li>Для BeRanked запишите фразу, дату успешного результата и глубину 100; не переносите старую позицию на время неудачной попытки.</li><li>Для ручного поиска запишите URL поиска, сортировку, фильтры, состояние входа, время и реально просмотренный диапазон. Если проверили только 30 результатов, отсутствие проекта не является результатом <code>&gt;100</code>.</li></ul>
      <p>Не измеряются популярность запроса и конкуренция. Сервис не гарантирует ранг, ленточку, просмотры или клиентов. Порядок добавления проекта и чтения результата описан в <a href="/help">инструкции BeRanked</a>.</p>
      <h2 id="plans-and-start">Тарифы и первый собственный скан</h2>
      <p>На 8 декабря 2026 года лимиты проектов и интервалы планового обновления в BeRanked такие:</p>
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Лимиты проектов и интервалы проверки">
        <p class="mb-3 text-xs sm:hidden">Таблицу можно прокрутить по горизонтали.</p>
        <table class="min-w-[520px] w-full"><thead><tr><th scope="col">Тариф BeRanked</th><th scope="col">Проекты</th><th scope="col">Интервал планового обновления</th></tr></thead><tbody><tr><th scope="row">Free</th><td>1</td><td>168 часов — 7 дней</td></tr><tr><th scope="row">Daily Fresh</th><td>3</td><td>72 часа — 3 дня</td></tr><tr><th scope="row">Pro Stream</th><td>10</td><td>24 часа</td></tr></tbody></table>
      </div>
      <p>Графики истории позиций доступны только в Pro Stream. Плановая проверка требует включённого мониторинга, активных тегов и достаточного баланса. Интервал не является обещанием завершения ровно в заданную минуту. Бесплатный аккаунт начинает с 90 кредитов; успешная проверка одной уникальной фразы расходует один кредит. Это стартовый баланс, а не автоматическое ежемесячное пополнение. Актуальные условия и баланс проверяйте на <a href="/plans">странице тарифов</a> и в своём аккаунте.</p>
      <p><strong>Следующий шаг:</strong> зарегистрируйтесь, подтвердите email, добавьте один свой публичный проект Behance и дождитесь первого успешного скана. До регистрации можно изучить подписанное демо выше; собственный результат появится после проверки вашего проекта.</p>
      <p><strong>Что делать, если позиция есть, а просмотров мало?</strong> Позиция по одной фразе не показывает, сколько людей её ищут. Например, для упаковки кофе откройте три похожих кейса в той же выдаче и вручную внесите их теги в <a href="/behance-competitor-analysis">сравнение проектов</a>. Если у двух работ встречается <code>coffee packaging</code>, это повод проверить формулировку на своём проекте. По трём работам нельзя оценить спрос.</p>
      <p>Проверьте и сам текст. Если «Разработал дизайн» можно сказать о любом кейсе, <a href="/behance-description-generator">соберите описание по шагам</a>. Уточните задачу и свою роль, например «Для обжарщика я разработал систему этикеток для трёх сортов кофе». Используйте только факты своего проекта.</p>
      <h2 id="sources">Источники и дата проверки</h2>
      <p>Редакционное обновление — 12 декабря 2026 года: добавлены собственные замеры BeRanked за этот день. Описание Pro опирается на официальную справку; реальный дневник отделён от фиксированного демо. Собственных измерений Behance Pro в статье нет.</p>
      <ul><li><a href="https://help.behance.net/hc/en-us/articles/23707509178011-Guide-Behance-Pro-Features" target="_blank" rel="noopener noreferrer">Behance: Pro Features, раздел Advanced Analytics</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204483864-Guide-Search-Filter-Creative-Work" target="_blank" rel="noopener noreferrer">Behance: поиск, сортировки и фильтры</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags" target="_blank" rel="noopener noreferrer">Behance: Project Tags</a></li></ul>
    `,
    titleEn: "Behance Pro Statistics and Tag Rankings: What to Measure and Where",
    subtitleEn: "A task matrix, measurement limits and an annotated BeRanked report that separates clicks from positions",
    excerptEn: "What Behance Pro search terms and traffic sources show, and what BeRanked rank checks measure. Includes a task matrix and a clearly labelled demo example.",
    categoryLabelEn: "Platform Algorithms",
    tableOfContentsEn: [
      { id: "different-questions", title: "Views, clicks and positions" },
      { id: "pro-statistics", title: "Where to find Behance Pro statistics" },
      { id: "measurement-matrix", title: "Tasks, metrics and sources" },
      { id: "real-rank-diary", title: "Real checks of our own case" },
      { id: "demo-example", title: "Reading the demonstration report" },
      { id: "measurement-method", title: "Comparing your own checks" },
      { id: "plans-and-start", title: "Plans and your first scan" },
      { id: "sources", title: "Sources and review date" },
    ],
    contentHtmlEn: `
      <h2 id="different-questions">Views, clicks and positions answer different questions</h2>
      <p>A project can receive views while being absent from the first 100 results for a particular phrase. A view may come from another query or another surface. A high position for one phrase alone does not tell you how many people search for it.</p>
      <p>Choose your question first: where have views already come from, or where does the project appear for your chosen words? Behance Pro statistics and BeRanked monitoring address different parts of that task. BeRanked does not replace Pro or access its private analytics.</p>
      <h2 id="pro-statistics">Where to find Behance Pro statistics</h2>
      <p>According to the <a href="https://help.behance.net/hc/en-us/articles/23707509178011-Guide-Behance-Pro-Features" target="_blank" rel="noopener noreferrer">official Behance Pro guide</a>, open <strong>Pro Stats</strong> from your profile. It includes internal and external traffic sources and <strong>Search terms</strong>: Behance queries that led people to click on projects. Collection begins with the Pro subscription; earlier data is unavailable.</p>
      <p>This describes documented features, not our own test of Pro. The BeRanked demonstration does not recreate Pro's interface or its analytics.</p>
      <h2 id="measurement-matrix">Task → metric → source → limitation</h2>
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Analytics tasks and sources comparison">
        <p class="mb-3 text-xs sm:hidden">You can scroll this table horizontally.</p>
        <table class="min-w-[720px] w-full"><caption>Choose a data source for your question</caption><thead><tr><th scope="col">Question</th><th scope="col">Metric</th><th scope="col">Where</th><th scope="col">Limit of the conclusion</th></tr></thead><tbody>
          <tr><th scope="row">Where did views come from?</th><td>Traffic sources</td><td>Behance Pro Stats</td><td>A referral source does not establish a position for every phrase you want to monitor.</td></tr>
          <tr><th scope="row">Which queries brought clicks?</th><td>Search terms</td><td>Behance Pro Stats</td><td>Queries with clicks are not a list of all the phrases you want to observe.</td></tr>
          <tr><th scope="row">Where is my project for a chosen phrase?</th><td>Position in the checked results</td><td>A completed BeRanked scan</td><td>Limited to the first 100 results; neither query volume nor client numbers are measured.</td></tr>
          <tr><th scope="row">Has the observed position changed?</th><td>Saved positions and history</td><td>BeRanked report and charts</td><td>Several comparable checks are needed. A rank difference does not establish its cause.</td></tr>
          <tr><th scope="row">Did the check finish?</th><td>Analysis status, error and last successful scan time</td><td>BeRanked project card</td><td>A failure is not a new &gt;100 result; an earlier successful position may remain.</td></tr>
          <tr><th scope="row">Did the work lead to a commission?</th><td>An actual enquiry and its source</td><td>Your own enquiry records</td><td>A position or a view alone does not confirm a commission.</td></tr>
        </tbody></table>
      </div>
      <h2 id="real-rank-diary">Real observation: BeRanked, December 12, 2026</h2>
      <p>Here is a real record without a found position, using <a href="https://www.behance.net/gallery/255061209/BeRanked-SaaS-Dashboard-UIUX-for-Behance-Search" target="_blank" rel="noopener noreferrer">our own BeRanked case</a>. The work was first published on Behance on August 31, 2026. These are completed checks, separate from the <a href="#demo-example">worked demo example below</a>.</p>
      <p>The phrases were taken from the case's ten tags. All three measurements used the same set; the list uses the wording recorded for the checks. Each list item is one phrase, including <code>ui ux</code>:</p>
      <ul><li><code>ui ux</code></li><li><code>dashboard</code></li><li><code>web app</code></li><li><code>data visualization</code></li><li><code>interaction design</code></li><li><code>product design</code></li><li><code>saas</code></li><li><code>web design</code></li><li><code>behance</code></li><li><code>portfolio analytics</code></li></ul>
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Real checks of the BeRanked case on December 12, 2026">
        <p class="mb-3 text-xs sm:hidden">You can scroll this table horizontally.</p>
        <table class="min-w-[720px] w-full"><caption>December 12, 2026: completion times in Yekaterinburg, UTC+5</caption><thead><tr><th scope="col">Measurement</th><th scope="col">Case version</th><th scope="col">Checks without errors</th><th scope="col">Presence in the checked results</th></tr></thead><tbody>
          <tr><th scope="row"><time datetime="2026-12-12T00:58:30+05:00">00:58:30</time></th><td>Before the presentation update</td><td>10 of 10</td><td>Not found for any of the ten phrases</td></tr>
          <tr><th scope="row"><time datetime="2026-12-12T14:06:12+05:00">14:06:12</time></th><td>After the presentation update</td><td>10 of 10</td><td>Not found for any of the ten phrases</td></tr>
          <tr><th scope="row"><time datetime="2026-12-12T19:41:01+05:00">19:41:01</time></th><td>After the presentation update</td><td>10 of 10</td><td>Not found for any of the ten phrases</td></tr>
        </tbody></table>
      </div>
      <p><strong>How the data were collected.</strong> Requests for public project results were sent from the BeRanked server without signing in to Behance, using the same parameters without an explicit sort. The request was limited to 100 results; the actual number of returned items for each phrase was not saved in these records. Here, “not found” means absent from the checked items, not an exact position of 101 or absence from all Behance search. We do not calculate a numerical rank difference.</p>
      <p>Manual checks in the Behance interface and searches for the brand name are excluded from this series. The network and region were not recorded for each measurement; their consistency and the absence of personalization effects are unverified.</p>
      <p>The updated title, cover and case content were confirmed on the public page at 13:53 UTC+5; the Behance tags were kept unchanged. The first row describes the previous version, so the comparison conditions are not identical. External links to the case were also added after the second check.</p>
      <p><strong>What the observation establishes.</strong> Three error-free series in one day did not record the case for these phrases. They do not establish a sustained trend, the reason for absence or an isolated effect of the cover, title or links. Keep the checking method and note other changes alongside the next measurement. The <a href="https://dsgners.ru/vladkharin/561305-dnevnik-vidimosti-keysa-behance-chto-pokazali-proverki" target="_blank" rel="noopener noreferrer">full diary on Dsgners</a> provides the action timeline.</p>
      <p>For your own record, note the time, case version, phrases, errors, presence and other changes. Start with the <a href="/guides/kak-pravilno-podbirat-tegi-na-behance#rank-check-journal">blank rank-check CSV journal</a>.</p>
      <h2 id="demo-example">Three annotated rows from the existing demo</h2>
      <p><strong>These are demonstration data, not measurements.</strong> The <a href="/demo">interactive BeRanked demo</a> uses a fixed set of <strong>14 tags</strong>. Its numbers and charts explain the interface; they do not establish a real project's current ranks, view growth or the effect of changing tags. A refreshed demo opening timestamp is not a real scan timestamp.</p>
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Fixed demo data explained">
        <p class="mb-3 text-xs sm:hidden">You can scroll this table horizontally.</p>
        <table class="min-w-[720px] w-full"><caption>An illustration of fixed rows, not scan results</caption><thead><tr><th scope="col">Demo phrase</th><th scope="col">Fixed values</th><th scope="col">Reading this notation in your own report</th></tr></thead><tbody>
          <tr><th scope="row"><code>ui ux</code></th><td>Current 2, previous 5</td><td>In a real completed scan this would mean position 2, three places above the previous value. It would not explain the cause.</td></tr>
          <tr><th scope="row"><code>animation</code></th><td>Current &gt;100, previous 45</td><td>&gt;100 means the project was absent from the first 100 results of that particular check. It does not mean the project is absent everywhere.</td></tr>
          <tr><th scope="row"><code>typography</code></th><td>No measurement</td><td>An empty value is not rank zero, a &gt;100 result or a confirmed failure. Check the analysis status first.</td></tr>
        </tbody></table>
      </div>
      <p>Observing 14 phrases in the demo is not an instruction to enter 14 Project Tags on Behance. Behance has its own <a href="https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags" target="_blank" rel="noopener noreferrer">limit of up to 10 tags</a>; the monitored phrase set may include additional queries you select.</p>
      <h2 id="measurement-method">Comparing your own checks</h2>
      <ol>
        <li><strong>Choose a public project and relevant phrases.</strong> BeRanked observes your selected active tags and explicitly added queries. It does not edit your Behance tags.</li>
        <li><strong>Wait for a successful scan.</strong> Record the exact phrase, source and result date. Compare completed checks using one method; the <a href="/guides/algoritmy-poiska-i-rekomendatsij-behance">search guide</a> explains manual search separately.</li>
        <li><strong>Keep a change log.</strong> Use the <a href="/guides/kak-pravilno-podbirat-tegi-na-behance#rank-check-journal">blank CSV and worked rank-check journal</a>. Separately note edits to the title, tags and cover, and external sharing. Simultaneous changes make attribution to a single tag unreliable.</li>
        <li><strong>Compare several completed checks.</strong> Leave a missed or failed scan as missing. Consider a high position alongside available views, referrals and actual enquiries without treating them as interchangeable.</li>
      </ol>
      <p><strong>Manual search and BeRanked are separate sources.</strong> The service records a project's position within the first 100 results returned using BeRanked's method for the selected phrase. It does not guarantee a match with every visitor's manual Recommended results. Switching sources alone does not establish a rank change.</p>
      <ul><li>For BeRanked, record the phrase, successful result date and depth of 100; do not move an older position to the time of a failed attempt.</li><li>For manual search, record the search URL, sort, filters, sign-in state, time and depth actually inspected. Absence from 30 inspected results is not a <code>&gt;100</code> result.</li></ul>
      <p>Query popularity and competition are not measured. The service does not guarantee ranks, featured badges, views or clients. The <a href="/help">BeRanked instructions</a> explain adding a project and reading its report.</p>
      <h2 id="plans-and-start">Plans and your first scan</h2>
      <p>As of December 8, 2026, BeRanked project limits and scheduled update intervals are:</p>
      <div class="overflow-x-auto" role="region" tabindex="0" aria-label="Project limits and scan intervals">
        <p class="mb-3 text-xs sm:hidden">You can scroll this table horizontally.</p>
        <table class="min-w-[520px] w-full"><thead><tr><th scope="col">BeRanked plan</th><th scope="col">Projects</th><th scope="col">Scheduled update interval</th></tr></thead><tbody><tr><th scope="row">Free</th><td>1</td><td>168 hours — 7 days</td></tr><tr><th scope="row">Daily Fresh</th><td>3</td><td>72 hours — 3 days</td></tr><tr><th scope="row">Pro Stream</th><td>10</td><td>24 hours</td></tr></tbody></table>
      </div>
      <p>Rank history charts are available only on Pro Stream. Scheduled checks require monitoring to be enabled, active tags and sufficient credit balance. The interval does not promise completion at an exact minute. A free account starts with 90 credits; one successful check of a unique phrase costs one credit. This is a starting balance, not an automatic monthly refill. See <a href="/plans">plans</a> and your account for current terms and balance.</p>
      <p><strong>Next step:</strong> register, verify your email, add one of your own public Behance projects and wait for its first successful scan. You can explore the labelled demo beforehand; your own result requires a check of your project.</p>
      <p><strong>Ranking but getting few views?</strong> A position for one phrase cannot tell you how often people search for it. For a coffee packaging project, choose three similar cases in the same results and manually enter their tags in the <a href="/behance-competitor-analysis">project comparison tool</a>. If two use <code>coffee packaging</code>, you have a phrase to test on your own work. Three projects cannot establish search demand.</p>
      <p>Review your copy too. If “I designed it” could describe any case, <a href="/behance-description-generator">draft a description step by step</a>. State the brief and your role, for example “I designed a three-variety label system for a coffee roaster”. Use only facts from your own project.</p>
      <h2 id="sources">Sources and review date</h2>
      <p>Editorial update: December 12, 2026, adding our own BeRanked measurements from that day. Pro features are described using official documentation; the real diary is separate from the fixed demo. This article contains no first-hand measurements of Behance Pro.</p>
      <ul><li><a href="https://help.behance.net/hc/en-us/articles/23707509178011-Guide-Behance-Pro-Features" target="_blank" rel="noopener noreferrer">Behance: Pro Features, Advanced Analytics</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204483864-Guide-Search-Filter-Creative-Work" target="_blank" rel="noopener noreferrer">Behance: search, sorts and filters</a></li><li><a href="https://help.behance.net/hc/en-us/articles/204483954-Guide-Project-Tags" target="_blank" rel="noopener noreferrer">Behance: Project Tags</a></li></ul>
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
