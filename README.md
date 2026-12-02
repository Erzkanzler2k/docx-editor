# DocFlow

Бесплатный онлайн-редактор документов Word в браузере. Открывает и сохраняет
`.docx`, поддерживает форматирование, таблицы, изображения, поиск и замену,
печать в PDF и автосохранение. Без регистрации и без сервера.

**Сайт:** https://erzkanzler2k.github.io/docx-editor/

## Что умеет

- Абзацы, заголовки H1–H4, цитаты, блоки кода
- Жирный, курсив, подчёркивание, зачёркивание, код, над/подстрочный текст
- Гарнитура, размер, цвет текста, цвет выделения
- Выравнивание и абзацные отступы
- Маркированные, нумерованные и чек-листы
- Таблицы: вставка сеткой, добавление/удаление строк и колонок, объединение ячеек
- Изображения из файла и буфера обмена, изменение ширины
- Ссылки, разрыв страницы, горизонтальная линия
- Поиск и замена с подсветкой, переходом по совпадениям
- Импорт `.docx`, экспорт `.docx`, HTML, печать и PDF
- Список документов, переименование, дублирование, удаление
- Автосохранение в IndexedDB, тёмная тема, масштаб 50–200%
- Адаптивная вёрстка для телефонов и планшетов

## Чего нет (сознательно)

- Совместного редактирования и аккаунтов — нужен сервер
- Трекинга изменений и комментариев — нужна серверная модель версий
- Полной совместимости со сложной вёрсткой Word (колонтитулы, сноски,
  многоколоночный текст)
- Облачной синхронизации между устройствами

## Стек

Vite · React 19 · TypeScript · Tiptap 3 (ProseMirror) · mammoth (импорт docx) ·
docx (экспорт docx) · DOMPurify · IndexedDB · Vitest + Testing Library.

## Разработка

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 40 тестов
npm run typecheck
npm run build      # сборка в dist/
npm run preview
```

## Публикация

Пуш в `main` запускает GitHub Actions (`.github/workflows/deploy.yml`):
тесты → сборка → публикация на GitHub Pages. `base: './'` и hash-роутинг
позволяют сайту работать и на поддомене `github.io`, и на собственном домене
без пересборки.

## SEO и индексация

- `public/robots.txt`, `public/sitemap.xml`
- Мета-теги, Open Graph, Twitter Card, JSON-LD `WebApplication` в `index.html`
- IndexNow-ключ в корне сайта и скрипт пинга:

```bash
npm run seo:ping
# или для конкретного URL:
node scripts/indexnow.mjs https://erzkanzler2k.github.io/docx-editor/
```

IndexNow сообщает Яндексу и Bing об обновлении страницы. Google IndexNow
не поддерживает — там нужен Search Console. Инструкция по подключению
панелей: [docs/SEO.md](docs/SEO.md).

## Проверено

- 40 автотестов (`npm test`): расширения редактора, поиск/замена, хранилище,
  импорт и экспорт `.docx`, SEO-артефакты, smoke-тесты интерфейса.
- `tsc --noEmit` в strict-режиме — 0 ошибок.
- Экспортированный `.docx` открывается в LibreOffice Writer: A4, заголовок,
  абзацы, жирный текст, таблица и изображение на месте.
- Печать в PDF: A4, без интерфейса редактора.
- Lighthouse mobile на живом сайте:
  - лендинг — Performance 97, Accessibility 100, Best Practices 100, SEO 100
  - редактор — Performance 96, Accessibility 100, Best Practices 100, SEO 100
- IndexNow: `202 Accepted` от `api.indexnow.org` и `yandex.com/indexnow`.

## Документация

- [docs/SPEC.md](docs/SPEC.md) — спецификация и критерии приёмки
- [docs/TICKETS.md](docs/TICKETS.md) — тикеты и граф зависимостей
- [docs/SEO.md](docs/SEO.md) — Яндекс.Вебмастер, Google Search Console, IndexNow

## Лицензия

MIT. Проект не связан с Microsoft; Word — товарный знак Microsoft Corporation.
