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
  guideRu: { overview: string; algorithmTips: string[]; mistakesToAvoid: string[] };
  guideEn: { overview: string; algorithmTips: string[]; mistakesToAvoid: string[] };
}

// Editorial examples only. BeRanked does not measure tag demand or competition.
export const NICHE_TAGS_DATA: NicheCategory[] = [
  {
    slug: "ui-ux-design",
    icon: "📱",
    nameRu: "UI/UX и Мобильные приложения",
    nameEn: "UI/UX & Mobile Apps",
    titleRu: "Теги для Behance: UI/UX, интерфейсы и приложения",
    titleEn: "Behance Tag Ideas: UI/UX, Interfaces and Apps",
    metaDescRu: "Примеры тегов для проектов по теме «UI/UX, интерфейсы и приложения». Выберите подходящие слова и проверьте позиции своего кейса. Частотность и конкуренция не измерялись.",
    metaDescEn: "Example tags for ui/ux, interfaces and apps projects. Choose relevant phrases and check your project positions. Query volume and competition have not been measured.",
    tagsCount: 18,
    featuredTags: [
      "uiux",
      "app design",
      "mobile app",
      "figma",
      "dashboard"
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
      { tag: "minimalist design", descriptionRu: "Работа с намеренно ограниченным набором визуальных элементов.", descriptionEn: "Work with a deliberately restrained set of visual elements." }
    ],
    combos: [
      {
        nameRu: "UI/UX, интерфейсы и приложения: пример набора 1",
        nameEn: "UI/UX, Interfaces and Apps: example set 1",
        badgeRu: "Пример",
        badgeEn: "Example",
        tags: [
          "ui ux design",
          "mobile app design",
          "figma design",
          "saas dashboard",
          "clean ui",
          "ios design",
          "design system",
          "fintech app",
          "dark mode ui",
          "minimalist design"
        ]
      },
      {
        nameRu: "UI/UX, интерфейсы и приложения: пример набора 2",
        nameEn: "UI/UX, Interfaces and Apps: example set 2",
        badgeRu: "Пример",
        badgeEn: "Example",
        tags: [
          "saas dashboard",
          "fintech app",
          "crypto wallet",
          "ecommerce app",
          "mobile app design",
          "design system",
          "figma design",
          "web app design",
          "clean ui",
          "ui ux design"
        ]
      },
      {
        nameRu: "UI/UX, интерфейсы и приложения: пример набора 3",
        nameEn: "UI/UX, Interfaces and Apps: example set 3",
        badgeRu: "Пример",
        badgeEn: "Example",
        tags: [
          "clean ui",
          "dark mode ui",
          "design system",
          "crypto wallet",
          "ios design",
          "fintech app",
          "figma design",
          "ui ux design",
          "saas dashboard",
          "mobile app design"
        ]
      }
    ],
    guideRu: {
      overview: "Начните с результата проекта: что именно вы показываете и для какой задачи. Наборы выше служат идеями, а не рейтингом популярных запросов или обещанием просмотров.",
      algorithmTips: [
        "Оставляйте только теги, которые описывают показанную работу. Не обязательно использовать весь набор.",
        "Проверьте фразы в поиске Behance: похожи ли результаты на ваш проект?",
        "Зафиксируйте теги и условия поиска; сравнивайте несколько завершённых проверок позиций."
      ],
      mistakesToAvoid: [
        "Не добавляйте модные слова, инструменты или чужие бренды, которых нет в проекте.",
        "Не считайте высокий ранг по одной фразе доказательством спроса или гарантией заказов."
      ]
    },
    guideEn: {
      overview: "Start with the actual deliverable and its purpose. The sets above provide ideas, not a measured popularity ranking or a promise of views.",
      algorithmTips: [
        "Keep only tags describing the work shown. You do not need to use the whole set.",
        "Inspect Behance results for each phrase: do the projects resemble your work?",
        "Record the tags and search conditions, then compare several completed rank checks."
      ],
      mistakesToAvoid: [
        "Do not add unrelated trends, unused tools or other brands.",
        "A high rank for one phrase does not establish query demand or guarantee enquiries."
      ]
    }
  },
  {
    slug: "branding-identity",
    icon: "🏷️",
    nameRu: "Брендинг, Айдентика и Логотипы",
    nameEn: "Branding & Visual Identity",
    titleRu: "Теги для Behance: Брендинг, айдентика и логотипы",
    titleEn: "Behance Tag Ideas: Branding, Identity and Logos",
    metaDescRu: "Примеры тегов для проектов по теме «Брендинг, айдентика и логотипы». Выберите подходящие слова и проверьте позиции своего кейса. Частотность и конкуренция не измерялись.",
    metaDescEn: "Example tags for branding, identity and logos projects. Choose relevant phrases and check your project positions. Query volume and competition have not been measured.",
    tagsCount: 14,
    featuredTags: [
      "branding",
      "visual identity",
      "logo design",
      "brand identity",
      "packaging"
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
      { tag: "packaging branding", descriptionRu: "Применение фирменного стиля в дизайне упаковки.", descriptionEn: "Brand identity applied to packaging." }
    ],
    combos: [
      {
        nameRu: "Брендинг, айдентика и логотипы: пример набора 1",
        nameEn: "Branding, Identity and Logos: example set 1",
        badgeRu: "Пример",
        badgeEn: "Example",
        tags: [
          "branding identity",
          "visual identity",
          "logo design",
          "brand strategy",
          "brand guidelines",
          "typography design",
          "modern branding",
          "stationery design",
          "packaging branding",
          "minimal logo"
        ]
      },
      {
        nameRu: "Брендинг, айдентика и логотипы: пример набора 2",
        nameEn: "Branding, Identity and Logos: example set 2",
        badgeRu: "Пример",
        badgeEn: "Example",
        tags: [
          "brand strategy",
          "brand guidelines",
          "visual identity",
          "branding identity",
          "corporate identity",
          "typography design",
          "logo design",
          "modern branding",
          "stationery design",
          "brand identity"
        ]
      }
    ],
    guideRu: {
      overview: "Начните с результата проекта: что именно вы показываете и для какой задачи. Наборы выше служат идеями, а не рейтингом популярных запросов или обещанием просмотров.",
      algorithmTips: [
        "Оставляйте только теги, которые описывают показанную работу. Не обязательно использовать весь набор.",
        "Проверьте фразы в поиске Behance: похожи ли результаты на ваш проект?",
        "Зафиксируйте теги и условия поиска; сравнивайте несколько завершённых проверок позиций."
      ],
      mistakesToAvoid: [
        "Не добавляйте модные слова, инструменты или чужие бренды, которых нет в проекте.",
        "Не считайте высокий ранг по одной фразе доказательством спроса или гарантией заказов."
      ]
    },
    guideEn: {
      overview: "Start with the actual deliverable and its purpose. The sets above provide ideas, not a measured popularity ranking or a promise of views.",
      algorithmTips: [
        "Keep only tags describing the work shown. You do not need to use the whole set.",
        "Inspect Behance results for each phrase: do the projects resemble your work?",
        "Record the tags and search conditions, then compare several completed rank checks."
      ],
      mistakesToAvoid: [
        "Do not add unrelated trends, unused tools or other brands.",
        "A high rank for one phrase does not establish query demand or guarantee enquiries."
      ]
    }
  },
  {
    slug: "3d-motion-graphics",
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
        nameRu: "3D, анимация и CGI: пример набора 1",
        nameEn: "3D, Animation and CGI: example set 1",
        badgeRu: "Пример",
        badgeEn: "Example",
        tags: [
          "3d art design",
          "motion graphics",
          "blender 3d",
          "cinema 4d",
          "octane render",
          "3d animation",
          "abstract 3d",
          "product render 3d",
          "unreal engine 5",
          "cgi illustration"
        ]
      },
      {
        nameRu: "3D, анимация и CGI: пример набора 2",
        nameEn: "3D, Animation and CGI: example set 2",
        badgeRu: "Пример",
        badgeEn: "Example",
        tags: [
          "product render 3d",
          "3d art design",
          "octane render",
          "cinema 4d",
          "blender 3d",
          "commercial 3d",
          "motion graphics",
          "unreal engine 5",
          "3d animation",
          "clean 3d"
        ]
      }
    ],
    guideRu: {
      overview: "Начните с результата проекта: что именно вы показываете и для какой задачи. Наборы выше служат идеями, а не рейтингом популярных запросов или обещанием просмотров.",
      algorithmTips: [
        "Оставляйте только теги, которые описывают показанную работу. Не обязательно использовать весь набор.",
        "Проверьте фразы в поиске Behance: похожи ли результаты на ваш проект?",
        "Зафиксируйте теги и условия поиска; сравнивайте несколько завершённых проверок позиций."
      ],
      mistakesToAvoid: [
        "Не добавляйте модные слова, инструменты или чужие бренды, которых нет в проекте.",
        "Не считайте высокий ранг по одной фразе доказательством спроса или гарантией заказов."
      ]
    },
    guideEn: {
      overview: "Start with the actual deliverable and its purpose. The sets above provide ideas, not a measured popularity ranking or a promise of views.",
      algorithmTips: [
        "Keep only tags describing the work shown. You do not need to use the whole set.",
        "Inspect Behance results for each phrase: do the projects resemble your work?",
        "Record the tags and search conditions, then compare several completed rank checks."
      ],
      mistakesToAvoid: [
        "Do not add unrelated trends, unused tools or other brands.",
        "A high rank for one phrase does not establish query demand or guarantee enquiries."
      ]
    }
  },
  {
    slug: "web-design-landing",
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
        nameRu: "Веб-дизайн и лендинги: пример набора 1",
        nameEn: "Web Design and Landing Pages: example set 1",
        badgeRu: "Пример",
        badgeEn: "Example",
        tags: [
          "web design",
          "website design",
          "landing page design",
          "figma design",
          "responsive website",
          "saas website",
          "clean web design",
          "ecommerce website",
          "minimalist web",
          "ui ux web"
        ]
      }
    ],
    guideRu: {
      overview: "Начните с результата проекта: что именно вы показываете и для какой задачи. Наборы выше служат идеями, а не рейтингом популярных запросов или обещанием просмотров.",
      algorithmTips: [
        "Оставляйте только теги, которые описывают показанную работу. Не обязательно использовать весь набор.",
        "Проверьте фразы в поиске Behance: похожи ли результаты на ваш проект?",
        "Зафиксируйте теги и условия поиска; сравнивайте несколько завершённых проверок позиций."
      ],
      mistakesToAvoid: [
        "Не добавляйте модные слова, инструменты или чужие бренды, которых нет в проекте.",
        "Не считайте высокий ранг по одной фразе доказательством спроса или гарантией заказов."
      ]
    },
    guideEn: {
      overview: "Start with the actual deliverable and its purpose. The sets above provide ideas, not a measured popularity ranking or a promise of views.",
      algorithmTips: [
        "Keep only tags describing the work shown. You do not need to use the whole set.",
        "Inspect Behance results for each phrase: do the projects resemble your work?",
        "Record the tags and search conditions, then compare several completed rank checks."
      ],
      mistakesToAvoid: [
        "Do not add unrelated trends, unused tools or other brands.",
        "A high rank for one phrase does not establish query demand or guarantee enquiries."
      ]
    }
  },
  {
    slug: "packaging-label",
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
        nameRu: "Упаковка и этикетки: пример набора 1",
        nameEn: "Packaging and Labels: example set 1",
        badgeRu: "Пример",
        badgeEn: "Example",
        tags: [
          "packaging design",
          "label design",
          "box design",
          "sustainable packaging",
          "cosmetics packaging",
          "branding identity",
          "visual identity",
          "coffee packaging",
          "print design",
          "product packaging"
        ]
      }
    ],
    guideRu: {
      overview: "Начните с результата проекта: что именно вы показываете и для какой задачи. Наборы выше служат идеями, а не рейтингом популярных запросов или обещанием просмотров.",
      algorithmTips: [
        "Оставляйте только теги, которые описывают показанную работу. Не обязательно использовать весь набор.",
        "Проверьте фразы в поиске Behance: похожи ли результаты на ваш проект?",
        "Зафиксируйте теги и условия поиска; сравнивайте несколько завершённых проверок позиций."
      ],
      mistakesToAvoid: [
        "Не добавляйте модные слова, инструменты или чужие бренды, которых нет в проекте.",
        "Не считайте высокий ранг по одной фразе доказательством спроса или гарантией заказов."
      ]
    },
    guideEn: {
      overview: "Start with the actual deliverable and its purpose. The sets above provide ideas, not a measured popularity ranking or a promise of views.",
      algorithmTips: [
        "Keep only tags describing the work shown. You do not need to use the whole set.",
        "Inspect Behance results for each phrase: do the projects resemble your work?",
        "Record the tags and search conditions, then compare several completed rank checks."
      ],
      mistakesToAvoid: [
        "Do not add unrelated trends, unused tools or other brands.",
        "A high rank for one phrase does not establish query demand or guarantee enquiries."
      ]
    }
  }
];
