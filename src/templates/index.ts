import type { JSONContent } from '@tiptap/core';

export type TemplateId = 'resume' | 'contract' | 'letter';

export interface DocTemplate {
  id: TemplateId;
  title: string;
  description: string;
  content: JSONContent;
}

const text = (value: string, bold = false): JSONContent => ({
  type: 'text',
  text: value,
  ...(bold ? { marks: [{ type: 'bold' }] } : {}),
});

const p = (...content: JSONContent[]): JSONContent => ({ type: 'paragraph', content });

const h = (level: 1 | 2 | 3, value: string): JSONContent => ({
  type: 'heading',
  attrs: { level },
  content: [text(value)],
});

const bullets = (...items: string[]): JSONContent => ({
  type: 'bulletList',
  content: items.map((item) => ({ type: 'listItem', content: [p(text(item))] })),
});

const resume: JSONContent = {
  type: 'doc',
  content: [
    h(1, 'Иван Петров'),
    p(text('Frontend-разработчик · Москва · +7 900 000-00-00 · ivan@example.com')),
    h(2, 'Опыт работы'),
    h(3, 'ООО «Ромашка» — frontend-разработчик'),
    p(text('2023 — сейчас')),
    bullets(
      'Перевёл личный кабинет на React и TypeScript, время загрузки сократилось с 4 до 1,8 секунды.',
      'Настроил сборку на Vite и тесты на Vitest, регрессии ловим до релиза.',
      'Вёл компонентную библиотеку: 32 компонента, единые токены и документация.',
    ),
    h(3, 'Студия «Вектор» — junior-frontend-разработчик'),
    p(text('2021 — 2023')),
    bullets(
      'Собирал лендинги по макетам Figma, внедрил адаптивную сетку.',
      'Поддерживал 12 проектов на поддерживаемых версиях библиотек.',
    ),
    h(2, 'Навыки'),
    bullets('TypeScript, React, Vite, Tiptap', 'CSS, адаптивная вёрстка, доступность', 'Vitest, Playwright, GitHub Actions'),
    h(2, 'Образование'),
    p(text('МГУ имени М. В. Ломоносова, факультет ВМК, 2017–2021')),
  ],
};

const contract: JSONContent = {
  type: 'doc',
  content: [
    h(1, 'Договор оказания услуг'),
    p(text('г. Москва · 1 декабря 2026 года')),
    p(
      text('ООО «Ромашка», именуемое в дальнейшем «Заказчик», в лице генерального директора А. С. Иванова, с одной стороны, и Иван Петров, именуемый в дальнейшем «Исполнитель», с другой стороны, заключили настоящий договор о нижеследующем.'),
    ),
    h(2, '1. Предмет договора'),
    p(text('Исполнитель обязуется оказать услуги по разработке веб-приложения, а Заказчик обязуется принять результат и оплатить его.')),
    h(2, '2. Сроки'),
    p(text('Услуги оказываются с 1 декабря 2026 года по 31 января 2027 года. Результат передаётся по акту.')),
    h(2, '3. Стоимость и порядок расчётов'),
    p(text('Стоимость услуг составляет 120 000 ₽. Оплата производится в два этапа: 50% авансом и 50% после приёмки.')),
    h(2, '4. Подписи сторон'),
    {
      type: 'table',
      content: [
        {
          type: 'tableRow',
          content: [
            { type: 'tableHeader', content: [p(text('Заказчик'))] },
            { type: 'tableHeader', content: [p(text('Исполнитель'))] },
          ],
        },
        {
          type: 'tableRow',
          content: [
            { type: 'tableCell', content: [p(text('ООО «Ромашка»')), p(text('________ / А. С. Иванов'))] },
            { type: 'tableCell', content: [p(text('Иван Петров')), p(text('________ / И. С. Петров'))] },
          ],
        },
      ],
    },
  ],
};

const letter: JSONContent = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      attrs: { textAlign: 'right' },
      content: [text('Генеральному директору ООО «Ромашка»'), { type: 'hardBreak' }, text('А. С. Иванову')],
    },
    {
      type: 'paragraph',
      attrs: { textAlign: 'right' },
      content: [text('от Петрова Ивана Сергеевича')],
    },
    { type: 'heading', attrs: { level: 1, textAlign: 'center' }, content: [text('Заявление')] },
    p(text('Прошу предоставить мне ежегодный оплачиваемый отпуск с 12 по 16 января 2027 года.')),
    p(text('Дата: 1 декабря 2026 года')),
    p(text('Подпись: ________________')),
  ],
};

export const TEMPLATES: DocTemplate[] = [
  {
    id: 'resume',
    title: 'Резюме',
    description: 'Опыт, навыки и образование. Останется заменить текст на свой.',
    content: resume,
  },
  {
    id: 'contract',
    title: 'Договор оказания услуг',
    description: 'Стороны, предмет, сроки, оплата и подписи.',
    content: contract,
  },
  {
    id: 'letter',
    title: 'Заявление',
    description: 'Шапка, обращение и подпись — для кадровых документов.',
    content: letter,
  },
];

export function getTemplate(id: TemplateId): DocTemplate | undefined {
  return TEMPLATES.find((template) => template.id === id);
}

/** Глубокая копия, чтобы один документ не менял содержимое шаблона. */
export function templateContent(template: DocTemplate): JSONContent {
  return typeof structuredClone === 'function'
    ? structuredClone(template.content)
    : (JSON.parse(JSON.stringify(template.content)) as JSONContent);
}
