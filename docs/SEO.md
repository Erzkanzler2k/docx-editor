# Индексация сайта: Яндекс, Google, IndexNow

Сайт: `https://erzkanzler2k.github.io/docx-editor/`

## Что уже сделано в репозитории

- `robots.txt` — разрешает обход, указывает на sitemap
- `sitemap.xml` — единственный URL (лендинг с редактором)
- `<title>`, `description`, `keywords`, `canonical`, Open Graph, Twitter Card
- JSON-LD `WebApplication` с ценой 0 и списком возможностей
- IndexNow-ключ: `public/d0c7f4b2a91e4a3f8b6c5d2e1f0a9b7c.txt`
- Скрипт пинга: `npm run seo:ping`

## 1. Яндекс.Вебмастер (10 минут)

1. Откройте <https://webmaster.yandex.ru/> и войдите в свой аккаунт.
2. «Добавить сайт» → `https://erzkanzler2k.github.io/docx-editor/`.
3. Подтвердите права. Для проекта на GitHub Pages рабочий способ — **мета-тег**:
   скопируйте `<meta name="yandex-verification" content="...">` и пришлите мне —
   я вставлю его в `index.html` и запушу (или вставьте сами в `<head>`).
   Альтернатива — HTML-файл: положите его содержимое в `public/` с тем же именем.
4. После подтверждения: «Индексирование» → «Файлы Sitemap» → добавьте
   `https://erzkanzler2k.github.io/docx-editor/sitemap.xml`.
5. «Индексирование» → «Переобход страниц» → добавьте главную.

IndexNow уже отправляет пинг в Яндекс при каждом запуске `npm run seo:ping`.

## 2. Google Search Console

1. Откройте <https://search.google.com/search-console>.
2. «Добавить ресурс» → «Префикс URL» →
   `https://erzkanzler2k.github.io/docx-editor/`.
3. Подтверждение — **HTML-тег**: пришлите мне
   `<meta name="google-site-verification" content="...">`, я добавлю и задеплою.
4. «Файлы Sitemap» → добавьте `sitemap.xml`.
5. «Проверка URL» → главная → «Запросить индексирование».

Google не поддерживает IndexNow и не принимает пинг sitemap с 2023 года,
поэтому первый обход запускается только через Search Console.

## 3. IndexNow (уже работает)

```bash
npm run seo:ping
# → https://api.indexnow.org/indexnow → 200/202
# → https://yandex.com/indexnow         → 200/202
```

Ключ лежит в корне сайта, поэтому поисковик может проверить владение.
Пинг нужно повторять после крупных обновлений контента.

## 4. Проверка после публикации

```bash
curl -sI https://erzkanzler2k.github.io/docx-editor/ | head -3
curl -s https://erzkanzler2k.github.io/docx-editor/robots.txt
curl -s https://erzkanzler2k.github.io/docx-editor/sitemap.xml
curl -s https://erzkanzler2k.github.io/docx-editor/d0c7f4b2a91e4a3f8b6c5d2e1f0a9b7c.txt
```

Ожидаемо: `200`, sitemap с абсолютным URL, ключ IndexNow совпадает с именем файла.

## 5. Что влияет на позиции

- Уникальный текст на лендинге (≈700 слов) — уже есть
- Внутренние ссылки «Открыть редактор» — есть
- Скорость: стартовый JS ≈ 243 КБ gzip, тяжёлые библиотеки docx/mammoth
  грузятся только при импорте/экспорте
- Внешние ссылки: добавьте проект в каталоги, профили, статьи — без них
  новый домен индексируется медленно
- Обновления: после правок контента повторяйте `npm run seo:ping`
