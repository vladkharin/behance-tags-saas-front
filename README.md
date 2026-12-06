# BeRanked — frontend

Публичный сайт и личный кабинет мониторинга позиций проектов Behance.
React 19, TypeScript, Vite, Tailwind CSS, i18next и React Router. Backend —
[NestJS API](https://github.com/vladkharin/behance-tags-saas-back).

Кабинет добавляет публичный проект, показывает результаты/историю сканера,
баланс, тарифы и оплату. Публичная часть включает гайды и редакционные подборки
тегов. Подборки не измеряют частотность запросов; демо использует примерные
данные. Сервис не редактирует теги на Behance, не гарантирует позиции и не
имеет Telegram-бота или канала отчётов.

## Документация

- [Архитектура, маршруты и правила изменений](docs/FRONTEND.md)
- [Сборка, SEO, deploy и диагностика](docs/OPERATIONS.md)
- [Перенос старых URL статей](deploy/legacy-guide-redirects.md)

## Локальный запуск

Используйте Node.js 24 и npm, соответствующие CI.

```bash
npm ci
npm run dev
```

При запуске на localhost API по умолчанию — `http://localhost:3000`. Другой
backend задаётся через `VITE_API_URL` в локальном `.env.local` до сборки:

```dotenv
VITE_API_URL=http://localhost:3000
```

Это публичный адрес, а не место для секретов. Любое значение `VITE_*` может
попасть в браузерный bundle. API должен разрешать origin dev-сервера в CORS.
Production по умолчанию использует `https://behance-api.domcraft.digital`.
В Vite не настроен серверный proxy.

## Проверки и production-сборка

```bash
npm run lint
npm test -- --reporter=dot
npm run build
npm run check:seo
```

`build` делает TypeScript-проверку, браузерный bundle, временный SSR bundle и
пререндер публичных страниц. Публикуется каталог `dist`; `dist-ssr` нужен только
для генерации/проверок. `npm run preview` позволяет локально посмотреть сборку,
но HTTP 301/404 production проверяются отдельно через Nginx.

Основная ветка — `main`. После успешного CI GitHub Actions вызывает
ограниченную команду `deploy-beranked-frontend`. Сборка выполняется отдельно от
живого `dist`, с лимитами ресурсов и атомарной заменой каталога. Изменения
root-owned Nginx, включая карту старых URL, требуют отдельного системного
шага, описанного в документации.
