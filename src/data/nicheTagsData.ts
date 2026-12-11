export interface NicheTag {
  tag: string;
  descriptionRu: string;
  descriptionEn: string;
}

export interface PresetCombo {
  nameRu: string;
  nameEn: string;
  badgeRu: string;
  badgeEn: string;
  tags: string[];
  contextRu?: string;
  contextEn?: string;
  rationaleRu?: string;
  rationaleEn?: string;
  excludeRu?: string;
  excludeEn?: string;
}

export interface NicheCategory {
  slug: string;
  icon: string;
  nameRu: string;
  nameEn: string;
  titleRu: string;
  titleEn: string;
  metaDescRu: string;
  metaDescEn: string;
  tagsCount: number;
  featuredTags: string[];
  tags: NicheTag[];
  combos: PresetCombo[];
  updatedAt?: string;
  relatedGuides?: { slug: string; reasonRu: string; reasonEn: string }[];
  guideRu: { overview: string; algorithmTips: string[]; mistakesToAvoid: string[] };
  guideEn: { overview: string; algorithmTips: string[]; mistakesToAvoid: string[] };
}

// Editorial examples only. BeRanked does not measure tag demand or competition.
export const NICHE_TAGS_DATA: NicheCategory[] = [
  {
    slug: "ui-ux-design",
    updatedAt: "2026-12-09",
    icon: "📱",
    nameRu: "UI/UX и Мобильные приложения",
    nameEn: "UI/UX & Mobile Apps",
    titleRu: "Теги для Behance: UI/UX, интерфейсы и приложения",
    titleEn: "Behance Tag Ideas: UI/UX, Interfaces and Apps",
    metaDescRu: "Теги Behance для UI/UX: примеры финансового приложения, SaaS-панели и дизайн-системы. Объяснение выбора, лишние теги и гайды для проверки своего проекта.",
    metaDescEn: "Behance tags for UI/UX: fintech app, SaaS dashboard and design system examples. Why each phrase fits, what to leave out and guides for checking your own project.",
    tagsCount: 17,
    featuredTags: [
      "ui ux design",
      "mobile app design",
      "fintech app",
      "saas dashboard",
      "design system"
    ],
    tags: [
      { tag: "ui ux design", descriptionRu: "Интерфейс и пользовательские сценарии цифрового продукта.", descriptionEn: "Interface design and user flows for a digital product." },
      { tag: "mobile app design", descriptionRu: "Интерфейсы и сценарии мобильного приложения.", descriptionEn: "Screens and user flows for a mobile application." },
      { tag: "fintech app", descriptionRu: "Приложение для финансовых задач: платежи, бюджет или банковские операции.", descriptionEn: "An app for financial tasks such as payments, budgeting or banking." },
      { tag: "saas dashboard", descriptionRu: "Панель управления веб-сервисом с данными, показателями или настройками.", descriptionEn: "A web service dashboard with data, metrics or settings." },
      { tag: "figma design", descriptionRu: "Работа, созданная в Figma; добавляйте, если инструмент важен для кейса.", descriptionEn: "Work created in Figma, when the tool is relevant to the case study." },
      { tag: "design system", descriptionRu: "Компоненты, состояния и правила интерфейсной дизайн-системы.", descriptionEn: "Components, states and rules of an interface design system." },
      { tag: "clean ui", descriptionRu: "Интерфейс с лаконичной визуальной иерархией и небольшим количеством декоративных элементов.", descriptionEn: "An interface with a restrained visual hierarchy and little decoration." },
      { tag: "ios design", descriptionRu: "Интерфейс приложения для iOS.", descriptionEn: "An application interface designed for iOS." },
      { tag: "crypto wallet", descriptionRu: "Интерфейс криптовалютного кошелька.", descriptionEn: "A cryptocurrency wallet interface." },
      { tag: "ecommerce app", descriptionRu: "Мобильное приложение для каталога товаров и покупок.", descriptionEn: "A mobile app for browsing products and making purchases." },
      { tag: "dark mode ui", descriptionRu: "Интерфейс, для которого в кейсе показана тёмная тема.", descriptionEn: "An interface with a dark theme shown in the project." },
      { tag: "minimalist design", descriptionRu: "Работа с намеренно ограниченным набором визуальных элементов.", descriptionEn: "Work with a deliberately restrained set of visual elements." },
      { tag: "user flow", descriptionRu: "Последовательность действий и переходов пользователя, показанная в кейсе.", descriptionEn: "A sequence of user actions and transitions shown in the case study." },
      { tag: "web app design", descriptionRu: "Интерфейс приложения, работающего в браузере.", descriptionEn: "An application interface designed to work in a browser." },
      { tag: "data visualization", descriptionRu: "Графики и другие способы представления данных, разработанные для интерфейса.", descriptionEn: "Charts and other data displays designed for the interface." },
      { tag: "ui components", descriptionRu: "Набор элементов интерфейса с вариантами и состояниями.", descriptionEn: "Interface components with variants and states." },
      { tag: "design tokens", descriptionRu: "Именованные значения цветов, типографики, отступов и других свойств системы.", descriptionEn: "Named values for colors, typography, spacing and other system properties." }
    ],
    combos: [
      {
        nameRu: "Финансовое приложение для iOS",
        nameEn: "iOS fintech app",
        badgeRu: "Учебный пример",
        badgeEn: "Illustrative example",
        contextRu: "Учебный сценарий: баланс, переводы, история операций и переходы между экранами приложения для iOS. Макеты подготовлены в Figma.",
        contextEn: "Illustrative scenario: balances, transfers, transaction history and flows between screens of an iOS app. The layouts were created in Figma.",
        rationaleRu: "mobile app design задаёт формат, fintech app — предметную область, ios design — платформу. user flow относится к показанным переходам, а figma design — к использованному инструменту.",
        rationaleEn: "mobile app design describes the format, fintech app the subject and ios design the platform. user flow refers to the transitions shown, while figma design names the tool used.",
        excludeRu: "crypto wallet и ecommerce app здесь не нужны: криптовалюты и покупок в сценарии нет. Уберите ios design, если ваш проект не привязан к iOS.",
        excludeEn: "Leave out crypto wallet and ecommerce app: this scenario has no cryptocurrency or shopping. Remove ios design if your project is not specific to iOS.",
        tags: [
          "ui ux design",
          "mobile app design",
          "fintech app",
          "ios design",
          "user flow",
          "figma design"
        ]
      },
      {
        nameRu: "Аналитическая панель SaaS",
        nameEn: "SaaS analytics dashboard",
        badgeRu: "Учебный пример",
        badgeEn: "Illustrative example",
        contextRu: "Учебный сценарий: веб-панель сервиса с графиками продаж, фильтрами и таблицами в тёмной теме. В кейсе показаны макеты Figma для большого экрана.",
        contextEn: "Illustrative scenario: a web service dashboard with sales charts, filters and tables in a dark theme. The case study shows Figma layouts for a large screen.",
        rationaleRu: "saas dashboard и web app design описывают продукт и среду. data visualization соответствует графикам, dark mode ui — показанной теме; эти признаки точнее раскрывают работу, чем набор несвязанных отраслей.",
        rationaleEn: "saas dashboard and web app design describe the product and environment. data visualization matches the charts and dark mode ui the theme shown; these details describe the work more clearly than unrelated industries.",
        excludeRu: "Не добавляйте mobile app design и ios design к панели только для большого экрана. design system уместен, если вы действительно показываете компоненты и правила системы, а не только готовые экраны.",
        excludeEn: "Do not add mobile app design or ios design to a dashboard shown only on a large screen. Use design system when the case actually presents system components and rules, rather than finished screens alone.",
        tags: [
          "saas dashboard",
          "web app design",
          "data visualization",
          "ui ux design",
          "dark mode ui",
          "figma design"
        ]
      },
      {
        nameRu: "Дизайн-система веб-сервиса",
        nameEn: "Web app design system",
        badgeRu: "Учебный пример",
        badgeEn: "Illustrative example",
        contextRu: "Учебный сценарий: библиотека Figma для веб-сервиса с кнопками, полями, состояниями, токенами и светлой и тёмной темами.",
        contextEn: "Illustrative scenario: a Figma library for a web app with buttons, fields, states, tokens and both light and dark themes.",
        rationaleRu: "design system называет систему правил, ui components — её элементы, design tokens — значения свойств. web app design и dark mode ui уточняют область применения и одну из показанных тем.",
        rationaleEn: "design system names the rules, ui components their elements and design tokens the property values. web app design and dark mode ui specify the application and one of the demonstrated themes.",
        excludeRu: "Не называйте набор несвязанных экранов дизайн-системой без правил и состояний. Уберите dark mode ui, если тёмная тема не показана; отраслевые теги fintech app или ecommerce app нужны только при соответствующем применении.",
        excludeEn: "Do not label unrelated screens a design system without rules and states. Remove dark mode ui if no dark theme is shown; industry tags such as fintech app or ecommerce app need a relevant application.",
        tags: [
          "design system",
          "ui components",
          "design tokens",
          "figma design",
          "web app design",
          "dark mode ui"
        ]
      }
    ],
    relatedGuides: [
      { slug: "kak-pravilno-podbirat-tegi-na-behance", reasonRu: "Как отобрать релевантные фразы для формата и задачи вашего интерфейса.", reasonEn: "How to select relevant phrases for your interface format and task." },
      { slug: "5-oshibok-v-tegakh-iz-za-kotorykh-kejs-ne-vidyat", reasonRu: "Как различать недоступный кейс, неподходящую фразу и отсутствие в первых 100 результатах.", reasonEn: "How to distinguish an inaccessible case, an unsuitable phrase and absence from the first 100 results." },
      { slug: "statistika-behance-i-pozicii-po-tegam", reasonRu: "Чем позиция по фразе отличается от просмотров и статистики переходов Behance.", reasonEn: "How a phrase ranking differs from views and Behance traffic statistics." }
    ],
    guideRu: {
      overview: "Для интерфейса различайте формат продукта, пользовательскую задачу и показанные материалы. Три учебных сценария помогают выбрать подходящие фразы: используйте только те, которые подтверждает ваш кейс. Это примеры отбора, а не измерения популярности или результатов продвижения.",
      algorithmTips: [
        "Начните с формата: мобильное приложение, веб-панель или библиотека компонентов. Указывайте платформу только при явной привязке к ней.",
        "Добавляйте предметную область по показанным сценариям: переводы подтверждают финансовый контекст, графики — работу с данными.",
        "Теги инструментов и визуального стиля выбирайте по фактической работе. Не обязательно копировать весь учебный набор.",
        "Проверьте фразы в поиске Behance и сравнивайте завершённые проверки при одинаковых условиях; позиция относится к конкретной фразе и времени."
      ],
      mistakesToAvoid: [
        "Не смешивайте crypto wallet, ecommerce app и saas dashboard ради охвата: каждую область должны подтверждать материалы.",
        "Один красивый экран не подтверждает наличие дизайн-системы, исследования или пользовательского потока.",
        "Не считайте высокий ранг по одной фразе доказательством спроса, просмотров или будущих заказов."
      ]
    },
    guideEn: {
      overview: "For interfaces, distinguish the product format, user task and materials actually shown. These three illustrative scenarios help select suitable phrases: keep only those supported by your case. They are selection examples, not measured popularity or promotion results.",
      algorithmTips: [
        "Start with the format: a mobile app, web dashboard or component library. Name a platform only when the work is specific to it.",
        "Choose the subject from the scenarios shown: transfers support a finance context, while charts show work with data.",
        "Select tool and visual-style tags from the actual work. You do not need to copy the full illustrative set.",
        "Inspect Behance results and compare completed checks under the same conditions; a ranking refers to a particular phrase and time."
      ],
      mistakesToAvoid: [
        "Do not mix crypto wallet, ecommerce app and saas dashboard for reach: each subject needs supporting project material.",
        "A single attractive screen does not establish a design system, research or a user flow.",
        "A high rank for one phrase does not establish demand, views or future enquiries."
      ]
    }
  },
  {
    slug: "branding-identity",
    updatedAt: "2026-12-09",
    icon: "🏷️",
    nameRu: "Брендинг, Айдентика и Логотипы",
    nameEn: "Branding & Visual Identity",
    titleRu: "Теги для Behance: Брендинг, айдентика и логотипы",
    titleEn: "Behance Tag Ideas: Branding, Identity and Logos",
    metaDescRu: "Теги Behance для брендинга: примеры айдентики кафе, шрифтового логотипа и упаковки косметики. Объяснение выбора, лишние теги и гайды по оформлению кейса.",
    metaDescEn: "Behance branding tags: café identity, wordmark and cosmetics packaging examples. Why each phrase fits, what to leave out and guides for presenting your case study.",
    tagsCount: 18,
    featuredTags: [
      "visual identity",
      "logo design",
      "cafe branding",
      "wordmark logo",
      "cosmetic packaging"
    ],
    tags: [
      { tag: "branding identity", descriptionRu: "Разработка визуального образа бренда и его носителей.", descriptionEn: "A brand identity and its applications." },
      { tag: "visual identity", descriptionRu: "Система визуальных элементов: знак, цвет, типографика и графика.", descriptionEn: "A visual system of marks, color, typography and graphics." },
      { tag: "logo design", descriptionRu: "Разработка логотипа и его вариантов применения.", descriptionEn: "Logo design and its applications." },
      { tag: "brand strategy", descriptionRu: "Исследование, позиционирование и принципы бренда, показанные в кейсе.", descriptionEn: "Brand research, positioning and principles presented in the case study." },
      { tag: "minimal logo", descriptionRu: "Логотип с лаконичной формой и небольшим количеством деталей.", descriptionEn: "A logo with a simple form and few details." },
      { tag: "typography design", descriptionRu: "Типографическая композиция или разработка шрифтовых решений.", descriptionEn: "Typographic composition or type design." },
      { tag: "brand guidelines", descriptionRu: "Правила использования визуальной системы бренда.", descriptionEn: "Guidelines for using a brand visual system." },
      { tag: "modern branding", descriptionRu: "Современная стилистика брендинга; уточните её другими предметными тегами.", descriptionEn: "Contemporary branding, best paired with more specific project descriptions." },
      { tag: "stationery design", descriptionRu: "Визитки, бланки, конверты и другие печатные носители.", descriptionEn: "Business cards, letterheads, envelopes and related print materials." },
      { tag: "packaging branding", descriptionRu: "Применение фирменного стиля в дизайне упаковки.", descriptionEn: "Brand identity applied to packaging." },
      { tag: "cafe branding", descriptionRu: "Фирменный стиль кафе с показанными носителями и визуальными правилами.", descriptionEn: "Café branding with applications and visual rules shown in the project." },
      { tag: "menu design", descriptionRu: "Дизайн меню: структура, типографика и оформление списка блюд или напитков.", descriptionEn: "Menu structure, typography and layout for food or drinks." },
      { tag: "wordmark logo", descriptionRu: "Логотип, в котором название бренда выступает основным графическим знаком.", descriptionEn: "A logo whose main graphic mark is the brand name." },
      { tag: "lettering", descriptionRu: "Нарисованные или специально разработанные буквы, а не только набор готовым шрифтом.", descriptionEn: "Drawn or custom-developed letters, rather than typesetting alone." },
      { tag: "logo guidelines", descriptionRu: "Правила использования логотипа: охранное поле, размеры, фон и варианты.", descriptionEn: "Logo usage rules such as clear space, sizes, backgrounds and variants." },
      { tag: "packaging design", descriptionRu: "Дизайн упаковки с показанными макетами, развёртками или готовыми носителями.", descriptionEn: "Packaging design shown through layouts, dielines or finished applications." },
      { tag: "cosmetic packaging", descriptionRu: "Упаковка косметических продуктов: флаконы, банки, тюбики или коробки.", descriptionEn: "Packaging for cosmetic products, such as bottles, jars, tubes or boxes." },
      { tag: "label design", descriptionRu: "Графическое оформление и информационная иерархия этикетки.", descriptionEn: "A label's graphic design and information hierarchy." }
    ],
    combos: [
      {
        nameRu: "Айдентика локального кафе",
        nameEn: "Local café identity",
        badgeRu: "Учебный пример",
        badgeEn: "Illustrative example",
        contextRu: "Учебный сценарий: для кафе разработаны логотип, цветовая и типографическая система, меню, визитки и вывеска. В кейсе показано применение одних правил на разных носителях.",
        contextEn: "Illustrative scenario: a café logo, color and typography system, menu, business cards and signage. The case study shows consistent rules across different applications.",
        rationaleRu: "branding identity и visual identity описывают систему, cafe branding — сферу проекта. menu design и stationery design подтверждаются меню и визитками, а logo design — показанным логотипом.",
        rationaleEn: "branding identity and visual identity describe the system, while cafe branding identifies the business. menu design and stationery design match the menu and business cards, and logo design the logo shown.",
        excludeRu: "Не добавляйте packaging design, если упаковка не разработана. brand strategy нужен при показанном исследовании и позиционировании; одних макетов кафе для него недостаточно.",
        excludeEn: "Leave out packaging design if no packaging was developed. brand strategy needs research and positioning presented in the case; café mockups alone do not establish it.",
        tags: [
          "branding identity",
          "visual identity",
          "logo design",
          "cafe branding",
          "menu design",
          "stationery design"
        ]
      },
      {
        nameRu: "Шрифтовой логотип и правила использования",
        nameEn: "Wordmark and logo usage rules",
        badgeRu: "Учебный пример",
        badgeEn: "Illustrative example",
        contextRu: "Учебный сценарий: лаконичный логотип с нарисованными буквами, вариантами размера и правилами охранного поля. Полная фирменная система и упаковка в этом кейсе не разработаны.",
        contextEn: "Illustrative scenario: a restrained wordmark with custom-drawn letters, size variants and clear-space rules. A full brand identity and packaging were not developed in this case.",
        rationaleRu: "wordmark logo уточняет тип логотипа, typography design и lettering — работу с буквами. minimal logo соответствует лаконичной форме, logo guidelines — показанным правилам использования.",
        rationaleEn: "wordmark logo specifies the logo type, while typography design and lettering describe the letterforms. minimal logo matches the restrained form and logo guidelines the usage rules shown.",
        excludeRu: "Уберите lettering, если использован готовый шрифт без собственной разработки букв. Не добавляйте brand strategy, packaging branding и stationery design, если этих работ в кейсе нет.",
        excludeEn: "Remove lettering if the project only uses an existing font without custom letterforms. Leave out brand strategy, packaging branding and stationery design when those deliverables are absent.",
        tags: [
          "logo design",
          "wordmark logo",
          "typography design",
          "lettering",
          "minimal logo",
          "logo guidelines"
        ]
      },
      {
        nameRu: "Упаковка косметической линейки",
        nameEn: "Cosmetics packaging line",
        badgeRu: "Учебный пример",
        badgeEn: "Illustrative example",
        contextRu: "Учебный сценарий: три косметических продукта с флаконами, этикетками и развёртками коробок. Для линейки показаны общая палитра, графика и иерархия текста.",
        contextEn: "Illustrative scenario: three cosmetic products with bottles, labels and box dielines. The range shares a palette, graphics and text hierarchy.",
        rationaleRu: "cosmetic packaging называет предмет, packaging design и label design — разработанные носители. packaging branding и visual identity относятся к единой системе, typography design — к оформлению текста.",
        rationaleEn: "cosmetic packaging names the subject, and packaging design and label design the deliverables. packaging branding and visual identity refer to the shared system, typography design to the text treatment.",
        excludeRu: "brand strategy не нужен без исследования и позиционирования. 3d render уместен для собственного рендера; использование готового мокапа само по себе этого не подтверждает.",
        excludeEn: "Leave out brand strategy without research and positioning. 3d render fits an actual render you created; using a ready-made mockup alone does not establish that work.",
        tags: [
          "packaging branding",
          "packaging design",
          "cosmetic packaging",
          "label design",
          "typography design",
          "visual identity"
        ]
      }
    ],
    relatedGuides: [
      { slug: "kak-pravilno-podbirat-tegi-na-behance", reasonRu: "Как выбирать фразы по предмету, носителю и стилю вашего проекта.", reasonEn: "How to choose phrases for your project's subject, deliverables and style." },
      { slug: "kak-oformit-kejs-chtoby-ego-zametili-klienty", reasonRu: "Как показать задачу, систему и носители бренда в понятной последовательности.", reasonEn: "How to present the brand's task, system and applications in a clear sequence." },
      { slug: "analiz-konkurentov-na-behance-cherez-tegi", reasonRu: "Как находить идеи тегов в сопоставимых работах и проверять, подходят ли они вашему проекту.", reasonEn: "How to find tag ideas in comparable work and check whether they fit your project." }
    ],
    guideRu: {
      overview: "Различайте отдельный логотип, целостный фирменный стиль и применение бренда на упаковке. Три учебных сценария связывают теги с конкретными работами, а не с обещанием охвата. Выбирайте фразы по тому, что действительно разработано и показано в вашем кейсе.",
      algorithmTips: [
        "Начните с объёма работы: логотип, система айдентики, меню или упаковка. Добавляйте сферу бизнеса, если она соответствует реальному проекту.",
        "Указывайте typography design или lettering по работе с буквами, а не просто из-за наличия текста на мокапе.",
        "brand strategy и brand guidelines выбирайте по показанному исследованию и правилам. Красивое применение логотипа не заменяет эти материалы.",
        "Сравните результаты поиска с похожими работами и фиксируйте условия проверки своих позиций. Наборы на странице не ранжированы по частотности."
      ],
      mistakesToAvoid: [
        "Не объявляйте отдельный логотип полной системой айдентики, если система не показана.",
        "Меню, упаковка и печатные носители не следуют из наличия одного логотипа: добавляйте эти теги только для выполненных работ.",
        "Не называйте учебный набор популярным, измеренным или гарантирующим рост просмотров."
      ]
    },
    guideEn: {
      overview: "Distinguish a standalone logo, a complete identity system and branding applied to packaging. These three illustrative scenarios connect tags to specific work, rather than promised reach. Choose phrases for what was actually developed and presented in your case.",
      algorithmTips: [
        "Start with the scope: a logo, identity system, menu or packaging. Add the business category when it matches the actual project.",
        "Use typography design or lettering for work on letterforms, rather than the mere presence of text on a mockup.",
        "Choose brand strategy and brand guidelines when research and usage rules are presented. Attractive logo applications do not replace those materials.",
        "Compare search results with similar work and record the conditions of your own rank checks. The sets on this page are not ranked by query volume."
      ],
      mistakesToAvoid: [
        "Do not describe a standalone logo as a complete identity system when no system is shown.",
        "Menus, packaging and stationery do not follow from a logo alone: add these tags only for deliverables you created.",
        "Do not present an illustrative set as popular, measured or a guarantee of more views."
      ]
    }
  },
  {
    slug: "3d-motion-graphics",
    updatedAt: "2026-12-11",
    icon: "🧊",
    nameRu: "3D графика, Моушн и CGI",
    nameEn: "3D Art, Motion & CGI",
    titleRu: "Теги для Behance: 3D, анимация и CGI",
    titleEn: "Behance Tag Ideas: 3D, Animation and CGI",
    metaDescRu: "Примеры тегов для проектов по теме «3D, анимация и CGI». Выберите подходящие слова и проверьте позиции своего кейса. Частотность и конкуренция не измерялись.",
    metaDescEn: "Example tags for 3d, animation and cgi projects. Choose relevant phrases and check your project positions. Query volume and competition have not been measured.",
    tagsCount: 13,
    featuredTags: [
      "3d design",
      "motion graphics",
      "blender 3d",
      "cinema 4d",
      "octane render"
    ],
    tags: [
      { tag: "3d art design", descriptionRu: "Художественная работа, созданная средствами трёхмерной графики.", descriptionEn: "Artwork created using three-dimensional graphics." },
      { tag: "motion graphics", descriptionRu: "Анимированная графика, типографика или композиция.", descriptionEn: "Animated graphics, typography or compositions." },
      { tag: "blender 3d", descriptionRu: "Трёхмерная работа, созданная в Blender.", descriptionEn: "Three-dimensional work created in Blender." },
      { tag: "cinema 4d", descriptionRu: "Работа, при создании которой использовалась Cinema 4D.", descriptionEn: "Work produced using Cinema 4D." },
      { tag: "octane render", descriptionRu: "Изображение или анимация с рендерингом в OctaneRender.", descriptionEn: "An image or animation rendered with OctaneRender." },
      { tag: "abstract 3d", descriptionRu: "Абстрактная композиция из трёхмерных форм.", descriptionEn: "An abstract composition of three-dimensional forms." },
      { tag: "product render 3d", descriptionRu: "Трёхмерная визуализация физического продукта.", descriptionEn: "A three-dimensional visualization of a physical product." },
      { tag: "unreal engine 5", descriptionRu: "Работа, созданная с использованием Unreal Engine 5.", descriptionEn: "Work created using Unreal Engine 5." },
      { tag: "3d animation", descriptionRu: "Анимация трёхмерных объектов, сцен или персонажей.", descriptionEn: "Animation of three-dimensional objects, scenes or characters." }
    ],
    combos: [
      {
        nameRu: "Статичная визуализация продукта в Blender",
        nameEn: "Static product visualization in Blender",
        badgeRu: "Учебный пример",
        badgeEn: "Illustrative example",
        contextRu: "Учебный сценарий: три статичных изображения флакона. Модель и материалы созданы в Blender, рендер выполнен в Cycles; композиция лаконичная, анимации нет.",
        contextEn: "Illustrative scenario: three still images of a bottle. Modeling and materials were made in Blender and rendered with Cycles; the composition is restrained and there is no animation.",
        rationaleRu: "product render 3d описывает результат, blender 3d — инструмент, cgi illustration — компьютерную иллюстрацию. commercial 3d относится к рекламной подаче продукта, clean 3d — к лаконичной композиции.",
        rationaleEn: "product render 3d describes the deliverable, blender 3d the tool, and cgi illustration the computer-generated image. commercial 3d fits the advertising presentation and clean 3d the restrained composition.",
        excludeRu: "Не добавляйте motion graphics и 3d animation к неподвижным изображениям. octane render, cinema 4d и unreal engine 5 здесь не использованы.",
        excludeEn: "Leave out motion graphics and 3d animation for still images. octane render, cinema 4d and unreal engine 5 were not used here.",
        tags: [
          "product render 3d",
          "3d art design",
          "blender 3d",
          "commercial 3d",
          "clean 3d",
          "cgi illustration"
        ]
      },
      {
        nameRu: "Абстрактный анимационный ролик",
        nameEn: "Abstract motion piece",
        badgeRu: "Учебный пример",
        badgeEn: "Illustrative example",
        contextRu: "Учебный сценарий: движущиеся трёхмерные формы и типографика в коротком ролике. Сцена и анимация сделаны в Cinema 4D, рендер — в OctaneRender.",
        contextEn: "Illustrative scenario: moving three-dimensional forms and typography in a short piece. The scene and animation were made in Cinema 4D and rendered with OctaneRender.",
        rationaleRu: "motion graphics описывает графический ролик, 3d animation — движение объектов, abstract 3d — характер сцены. Теги Cinema 4D и OctaneRender подтверждаются процессом работы.",
        rationaleEn: "motion graphics describes the graphic piece, 3d animation the moving objects, and abstract 3d the scene. The Cinema 4D and OctaneRender tags are supported by the process.",
        excludeRu: "Не переносите blender 3d из соседнего примера без использования Blender. product render 3d нужен, если в ролике действительно представлен продукт.",
        excludeEn: "Do not carry blender 3d over from another example unless Blender was used. product render 3d fits only if the piece actually presents a product.",
        tags: [
          "motion graphics",
          "3d animation",
          "abstract 3d",
          "cinema 4d",
          "octane render"
        ]
      }
    ],
    relatedGuides: [
      { slug: "kak-pravilno-podbirat-tegi-na-behance", reasonRu: "Как проверить предметные фразы и подготовить собственный список.", reasonEn: "How to review subject phrases and prepare your own list." },
      { slug: "analiz-konkurentov-na-behance-cherez-tegi", reasonRu: "Как отбирать идеи из сопоставимых работ, не копируя их целиком.", reasonEn: "How to select ideas from comparable work without copying entire sets." }
    ],
    guideRu: {
      overview: "Разделите предмет изображения, наличие движения и реально использованные инструменты. Два учебных сценария требуют разных наборов. Частотность и конкуренция этих фраз не измерялись.",
      algorithmTips: [
        "Начните с результата: статичный рендер, графический ролик или иллюстрация окружения.",
        "Теги Blender, Cinema 4D, OctaneRender и Unreal Engine выбирайте по процессу, а не одновременно ради охвата.",
        "Проверьте, похожи ли результаты по предметной фразе на ваши материалы; один кадр не подтверждает наличие анимации."
      ],
      mistakesToAvoid: [
        "Не называйте статичные мокапы 3d animation и не обещайте интерактивность по одному изображению из движка.",
        "Стилистическое слово clean 3d не заменяет описание предмета. Высокое место по фразе не показывает спрос на неё."
      ]
    },
    guideEn: {
      overview: "Separate the subject, the presence of movement and the tools actually used. These two illustrative scenarios need different sets. Phrase volume and competition were not measured.",
      algorithmTips: [
        "Identify the deliverable first: a still render, motion piece or environment illustration.",
        "Choose Blender, Cinema 4D, OctaneRender and Unreal Engine from the actual process, rather than combining them for reach.",
        "Check whether results for the subject phrase resemble your materials; one frame does not establish an animation."
      ],
      mistakesToAvoid: [
        "Do not label still mockups 3d animation or claim interactivity from one engine screenshot.",
        "A style phrase such as clean 3d does not replace the subject. A high position does not establish demand."
      ]
    }
  },
  {
    slug: "web-design-landing",
    updatedAt: "2026-12-11",
    icon: "🌐",
    nameRu: "Веб-дизайн, Лендинги и Сайты",
    nameEn: "Web Design & Landing Pages",
    titleRu: "Теги для Behance: Веб-дизайн и лендинги",
    titleEn: "Behance Tag Ideas: Web Design and Landing Pages",
    metaDescRu: "Примеры тегов для проектов по теме «Веб-дизайн и лендинги». Выберите подходящие слова и проверьте позиции своего кейса. Частотность и конкуренция не измерялись.",
    metaDescEn: "Example tags for web design and landing pages projects. Choose relevant phrases and check your project positions. Query volume and competition have not been measured.",
    tagsCount: 13,
    featuredTags: [
      "web design",
      "website design",
      "landing page",
      "figma",
      "responsive"
    ],
    tags: [
      { tag: "web design", descriptionRu: "Визуальный дизайн и структура веб-страниц.", descriptionEn: "The visual design and structure of web pages." },
      { tag: "website design", descriptionRu: "Дизайн сайта с показанными страницами и пользовательскими сценариями.", descriptionEn: "Website design with page layouts and user flows." },
      { tag: "landing page design", descriptionRu: "Дизайн посадочной страницы для продукта, услуги или события.", descriptionEn: "A landing page for a product, service or event." },
      { tag: "responsive website", descriptionRu: "Сайт, для которого показана адаптация к разным размерам экрана.", descriptionEn: "A website shown at different screen sizes." },
      { tag: "clean web design", descriptionRu: "Веб-дизайн с лаконичной композицией и ясной визуальной иерархией.", descriptionEn: "Web design with a restrained composition and clear visual hierarchy." },
      { tag: "saas website", descriptionRu: "Сайт программного сервиса: продукт, функции и сценарии использования.", descriptionEn: "A software service website presenting its product, features and use cases." },
      { tag: "ecommerce website", descriptionRu: "Сайт магазина с каталогом, карточками товаров и оформлением заказа.", descriptionEn: "An online store with product listings, detail pages and checkout." },
      { tag: "minimalist web", descriptionRu: "Веб-дизайн с ограниченным набором визуальных средств.", descriptionEn: "Web design with a deliberately restrained visual vocabulary." }
    ],
    combos: [
      {
        nameRu: "Лендинг веб-сервиса",
        nameEn: "Web-service landing page",
        badgeRu: "Учебный пример",
        badgeEn: "Illustrative example",
        contextRu: "Учебный сценарий: маркетинговый сайт SaaS с описанием продукта, тарифами и формой заявки. Макеты Figma показывают большой экран и телефон; композиция лаконичная.",
        contextEn: "Illustrative scenario: a SaaS marketing site with a product explanation, pricing and an enquiry form. Figma layouts show desktop and phone versions with a restrained composition.",
        rationaleRu: "landing page design и saas website описывают задачу сайта, responsive website — адаптацию. figma design подтверждается инструментом, minimalist web — характером оформления.",
        rationaleEn: "landing page design and saas website describe the site, responsive website its adaptations, figma design the tool, and minimalist web the visual approach.",
        excludeRu: "Не добавляйте ecommerce website без каталога и покупки. Сайт сервиса не равен saas dashboard: панель самого продукта здесь не показана.",
        excludeEn: "Leave out ecommerce website without a catalog and purchase flow. A service website is not a saas dashboard: the product dashboard is not shown here.",
        tags: [
          "web design",
          "website design",
          "landing page design",
          "saas website",
          "responsive website",
          "figma design",
          "minimalist web"
        ]
      },
      {
        nameRu: "Интернет-магазин с оформлением заказа",
        nameEn: "Online store with checkout",
        badgeRu: "Учебный пример",
        badgeEn: "Illustrative example",
        contextRu: "Учебный сценарий: каталог одежды, карточка товара, корзина и оформление заказа в браузере. Показаны мобильная адаптация и сдержанная сетка; отдельного приложения для iOS нет.",
        contextEn: "Illustrative scenario: a clothing catalog, product page, cart and checkout in a browser. Responsive phone layouts and a restrained grid are shown, with no separate iOS app.",
        rationaleRu: "ecommerce website называет тип сайта, ui ux web — интерфейсные сценарии, responsive website — адаптацию. clean web design относится к показанной лаконичной сетке.",
        rationaleEn: "ecommerce website names the site type, ui ux web its interface flows, responsive website its adaptations, and clean web design the restrained grid shown.",
        excludeRu: "Уберите saas website и landing page design, если это многостраничный магазин без такой отдельной задачи. Мобильная версия сайта не является нативным приложением.",
        excludeEn: "Leave out saas website and landing page design when this is a multi-page store without those deliverables. A responsive website is not a native app.",
        tags: [
          "web design",
          "website design",
          "ecommerce website",
          "ui ux web",
          "responsive website",
          "clean web design"
        ]
      }
    ],
    relatedGuides: [
      { slug: "kak-oformit-kejs-chtoby-ego-zametili-klienty", reasonRu: "Как показать сценарии, адаптацию и свою роль в веб-проекте.", reasonEn: "How to present web flows, responsive layouts and your role." },
      { slug: "kak-pravilno-podbirat-tegi-na-behance", reasonRu: "Как отбирать фразы по задаче сайта, а не только по стилю.", reasonEn: "How to select phrases for the website's task rather than style alone." }
    ],
    guideRu: {
      overview: "Выбирайте слова по типу сайта и показанному сценарию: объяснить сервис или провести покупателя через заказ — разные задачи. Два учебных примера помогают отделить их; наборы не являются рейтингом поисковых запросов.",
      algorithmTips: [
        "Назовите тип сайта: лендинг, маркетинговый сайт сервиса или интернет-магазин.",
        "Пишите responsive website, когда в кейсе действительно есть адаптация; снимок одного большого экрана её не подтверждает.",
        "Инструмент и стиль дополняют предметные слова. Проверяйте каждую фразу по материалам проекта."
      ],
      mistakesToAvoid: [
        "Не смешивайте ecommerce website и saas website ради дополнительных показов, если у проекта одна другая задача.",
        "Не приравнивайте мобильную веб-версию к приложению и не обещайте спрос по высокой позиции."
      ]
    },
    guideEn: {
      overview: "Choose phrases for the site type and flow shown: explaining a service and taking a customer through checkout are different tasks. These two illustrative examples separate them; the sets are not query popularity rankings.",
      algorithmTips: [
        "Name the site type: a landing page, service marketing site or online store.",
        "Use responsive website when adaptations are actually shown; one desktop image does not establish them.",
        "Tools and style supplement subject terms. Check each phrase against the project materials."
      ],
      mistakesToAvoid: [
        "Do not combine ecommerce website and saas website for reach when the project serves a different task.",
        "Do not equate a responsive web layout with an app or infer demand from a high position."
      ]
    }
  },
  {
    slug: "packaging-label",
    updatedAt: "2026-12-11",
    icon: "📦",
    nameRu: "Упаковка, Этикетки и Продуктовый дизайн",
    nameEn: "Packaging & Label Design",
    titleRu: "Теги для Behance: Упаковка и этикетки",
    titleEn: "Behance Tag Ideas: Packaging and Labels",
    metaDescRu: "Примеры тегов для проектов по теме «Упаковка и этикетки». Выберите подходящие слова и проверьте позиции своего кейса. Частотность и конкуренция не измерялись.",
    metaDescEn: "Example tags for packaging and labels projects. Choose relevant phrases and check your project positions. Query volume and competition have not been measured.",
    tagsCount: 12,
    featuredTags: [
      "packaging design",
      "label design",
      "box design",
      "branding",
      "print"
    ],
    tags: [
      { tag: "packaging design", descriptionRu: "Дизайн упаковки с показанными формой, графикой или развёрткой.", descriptionEn: "Packaging design showing form, graphics or dielines." },
      { tag: "label design", descriptionRu: "Графика и информационная иерархия этикетки.", descriptionEn: "The graphics and information hierarchy of a product label." },
      { tag: "box design", descriptionRu: "Конструкция или графическое оформление коробки.", descriptionEn: "The structure or graphic design of a box." },
      { tag: "sustainable packaging", descriptionRu: "Упаковка с описанными в кейсе решениями по материалам, повторному использованию или переработке.", descriptionEn: "Packaging with documented material, reuse or recycling choices." },
      { tag: "cosmetics packaging", descriptionRu: "Упаковка косметических продуктов.", descriptionEn: "Packaging for cosmetic products." },
      { tag: "coffee packaging", descriptionRu: "Упаковка кофе с показанной графикой и маркировкой.", descriptionEn: "Coffee packaging with graphics and labeling." }
    ],
    combos: [
      {
        nameRu: "Упаковка кофе с коробкой и этикеткой",
        nameEn: "Coffee packaging with a box and label",
        badgeRu: "Учебный пример",
        badgeEn: "Illustrative example",
        contextRu: "Учебный сценарий: коробка, этикетка и графика упаковки кофе. Показаны развёртка, иерархия текста и статичные мокапы, без исследования экологического следа.",
        contextEn: "Illustrative scenario: a box, label and graphics for coffee packaging. Dielines, text hierarchy and still mockups are shown, without an environmental-footprint study.",
        rationaleRu: "coffee packaging называет продукт, box design и label design — носители, print design — печатную графику. packaging design и product packaging описывают задачу в целом.",
        rationaleEn: "coffee packaging names the product, box design and label design the deliverables, and print design the print graphics. packaging design and product packaging describe the wider task.",
        excludeRu: "Уберите cosmetics packaging: косметики в проекте нет. sustainable packaging требует описанных решений по материалам, повторному использованию или переработке; зелёного цвета недостаточно.",
        excludeEn: "Leave out cosmetics packaging: the project contains no cosmetics. sustainable packaging needs documented material, reuse or recycling choices; a green color is insufficient.",
        tags: [
          "coffee packaging",
          "packaging design",
          "label design",
          "box design",
          "print design",
          "product packaging"
        ]
      },
      {
        nameRu: "Этикетки косметической линейки",
        nameEn: "Cosmetic product labels",
        badgeRu: "Учебный пример",
        badgeEn: "Illustrative example",
        contextRu: "Учебный сценарий: этикетки трёх косметических продуктов и единая графическая система. Показаны палитра, типографика и варианты размеров; конструкция коробки не разрабатывалась.",
        contextEn: "Illustrative scenario: labels for three cosmetic products with a consistent graphic system. Color, typography and size variants are shown; no box structure was designed.",
        rationaleRu: "cosmetics packaging задаёт продуктовую область, label design — носитель, visual identity и branding identity — показанную единую визуальную систему.",
        rationaleEn: "cosmetics packaging identifies the product area, label design the deliverable, and visual identity and branding identity the consistent visual system shown.",
        excludeRu: "Не добавляйте box design без работы с коробкой. Готовый мокап не подтверждает разработку конструкции или собственный 3D-рендер.",
        excludeEn: "Do not add box design without box-design work. A ready-made mockup does not establish structural design or an original 3D render.",
        tags: [
          "cosmetics packaging",
          "label design",
          "packaging design",
          "visual identity",
          "branding identity",
          "product packaging"
        ]
      }
    ],
    relatedGuides: [
      { slug: "analiz-konkurentov-na-behance-cherez-tegi", reasonRu: "Как проверить, подходят ли найденные в других проектах фразы вашим носителям.", reasonEn: "How to check whether phrases from other projects fit your deliverables." },
      { slug: "kak-oformit-kejs-chtoby-ego-zametili-klienty", reasonRu: "Как разделить графику, конструкцию и подачу готовой упаковки.", reasonEn: "How to distinguish graphics, structure and the presentation of finished packaging." }
    ],
    guideRu: {
      overview: "Различайте продукт, разработанный носитель и подтверждённые решения по материалам. Два учебных примера показывают, почему коробка кофе и косметическая этикетка требуют разных фраз. Частотность и экологический эффект не измерялись.",
      algorithmTips: [
        "Сначала назовите продукт и носитель: упаковка кофе, косметическая этикетка или коробка.",
        "Отличайте графический дизайн от разработки конструкции; готовый мокап не подтверждает оба вида работы.",
        "Для sustainable packaging опишите материал, сборку или повторное использование и пределы утверждения."
      ],
      mistakesToAvoid: [
        "Не смешивайте coffee packaging и cosmetics packaging, если в кейсе один другой продукт.",
        "Не объявляйте упаковку экологичной по цвету или стилю. Тег и высокая позиция не подтверждают экологический эффект или спрос."
      ]
    },
    guideEn: {
      overview: "Separate the product, the deliverable designed and documented material choices. These two illustrative examples explain why coffee boxes and cosmetic labels need different phrases. Phrase volume and environmental effects were not measured.",
      algorithmTips: [
        "Name the product and deliverable first: coffee packaging, a cosmetic label or a box.",
        "Separate graphic and structural design; a ready-made mockup does not establish both.",
        "For sustainable packaging, explain materials, assembly or reuse and the limits of the claim."
      ],
      mistakesToAvoid: [
        "Do not mix coffee packaging and cosmetics packaging when the case serves a different product.",
        "Do not infer environmental performance from color or style. A tag and a high rank establish neither environmental effects nor demand."
      ]
    }
  }
];
