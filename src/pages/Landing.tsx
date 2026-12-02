import {
  ArrowRight,
  Check,
  Download,
  Link2,
  Moon,
  Printer,
  ShieldCheck,
  Table,
  Type,
  AlertCircle,
} from 'lucide-react';
import { useTheme } from '../lib/hooks';

const FEATURES = [
  {
    icon: Type,
    title: 'Полное форматирование',
    text: 'Заголовки, гарнитуры и размеры, цвет и выделение, списки и чек-листы, отступы, выравнивание, надстрочные и подстрочные знаки.',
  },
  {
    icon: Table,
    title: 'Таблицы и изображения',
    text: 'Вставка таблицы сеткой, добавление и удаление строк и колонок, объединение ячеек. Картинки — из файла или буфера обмена.',
  },
  {
    icon: Download,
    title: 'Настоящий .docx',
    text: 'Открывайте файлы Word и сохраняйте обратно в .docx. Документ откроется в Microsoft Word, LibreOffice и Google Docs.',
  },
  {
    icon: Printer,
    title: 'Печать и PDF',
    text: 'Печать с корректной разметкой A4 и сохранение в PDF через системный диалог. Без сторонних сервисов.',
  },
  {
    icon: ShieldCheck,
    title: 'Данные остаются у вас',
    text: 'Текст хранится в IndexedDB вашего браузера. Никакой регистрации, аккаунтов и отправки документов на сервер.',
  },
  {
    icon: Moon,
    title: 'Тёмная тема и масштаб',
    text: 'Светлая и тёмная темы, масштаб от 50 до 200%, режим «по ширине» и полноэкранная работа.',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Откройте редактор',
    text: 'Одна кнопка — и вы в документе. Без регистрации, подтверждения почты и установки программ.',
  },
  {
    number: '02',
    title: 'Работайте с текстом',
    text: 'Пишите, оформляйте, вставляйте таблицы и картинки. Всё сохраняется автоматически в вашем браузере.',
  },
  {
    number: '03',
    title: 'Скачайте результат',
    text: 'Получите .docx для Word, HTML для сайта или PDF для печати. Файл остаётся вашим.',
  },
];

const FAQ = [
  {
    q: 'Это бесплатно?',
    a: 'Да. DocFlow работает целиком в браузере: нет серверов, подписок и рекламы. Платить не за что.',
  },
  {
    q: 'Куда сохраняются документы?',
    a: 'В локальное хранилище браузера (IndexedDB). Документы не покидают ваше устройство. Если очистить данные сайта, документы удалятся — поэтому важные файлы скачивайте в .docx.',
  },
  {
    q: 'Откроется ли мой файл из Word?',
    a: 'Да, для .docx используется конвертация в HTML. Простое форматирование, заголовки, списки, таблицы и картинки переносятся. Сложная вёрстка (колонтитулы, сноски, многоколоночный текст) может упроститься.',
  },
  {
    q: 'Сохранится ли оформление при экспорте в .docx?',
    a: 'Заголовки, абзацы, жирный и курсив, ссылки, списки, таблицы и изображения сохраняются. Экзотические шрифты могут быть заменены на стандартные.',
  },
  {
    q: 'Можно ли работать вместе с коллегами?',
    a: 'Совместного редактирования в реальном времени нет: для него нужен сервер. В этой версии документы локальные.',
  },
  {
    q: 'Работает ли на телефоне?',
    a: 'Да, интерфейс адаптируется: лента прокручивается, список документов открывается отдельной панелью, лист подстраивается по ширине.',
  },
  {
    q: 'Это официальный продукт Microsoft Word?',
    a: 'Нет. DocFlow — независимый бесплатный редактор, совместимый с форматом .docx. Microsoft Word — товарный знак Microsoft Corporation.',
  },
];

export function Landing() {
  const [theme, toggleTheme] = useTheme();

  return (
    <div className="landing" data-theme={theme}>
      <nav className="l-nav">
        <div className="l-wrap l-nav__inner">
          <a className="brand" href="#/" aria-label="DocFlow — на главную">
            <span className="brand__mark" aria-hidden="true">D</span>
            <span className="brand__name">DocFlow</span>
          </a>
          <div className="l-nav__links">
            <a href="#features">Возможности</a>
            <a href="#limits">Ограничения</a>
            <a href="#faq">Вопросы</a>
          </div>
          <button className="icon-btn" onClick={toggleTheme} aria-label="Переключить тему">
            <Moon size={17} />
          </button>
          <a className="btn btn--primary" href="#/app">
            Открыть редактор
          </a>
        </div>
      </nav>

      <header className="l-hero">
        <div className="l-wrap l-hero__inner">
          <div>
            <span className="eyebrow">
              <span className="eyebrow__dot" aria-hidden="true" />
              Бесплатно · без регистрации · без установки
            </span>
            <h1>
              Документы Word <em>в браузере</em>
            </h1>
            <p className="l-hero__lead">
              Пишите и оформляйте текст, вставляйте таблицы и картинки, открывайте
              и сохраняйте <strong>.docx</strong>, печатайте в PDF. Всё работает
              локально — файлы не уходят на чужой сервер.
            </p>
            <div className="l-hero__cta">
              <a className="btn btn--primary" href="#/app">
                Открыть редактор <ArrowRight size={16} />
              </a>
              <a className="btn" href="#features">
                Что внутри
              </a>
            </div>
            <ul className="l-hero__facts">
              <li><Check size={14} /> Файлы остаются у вас</li>
              <li><Check size={14} /> .docx на вход и выход</li>
              <li><Check size={14} /> Работает офлайн после загрузки</li>
            </ul>
          </div>

          <div className="mock" aria-hidden="true">
            <div className="mock__bar">
              <span className="mock__dot" />
              <span className="mock__dot" />
              <span className="mock__dot" />
              <span className="mock__title">Отчёт за квартал.docx</span>
            </div>
            <div className="mock__ribbon">
              <span className="mock__pill" style={{ width: 58 }} />
              <span className="mock__pill" style={{ width: 34 }} />
              <span className="mock__pill" style={{ width: 42 }} />
              <span className="mock__pill" style={{ width: 28 }} />
              <span className="mock__pill" style={{ width: 66 }} />
            </div>
            <div className="mock__body">
              <div className="mock__page">
                <div className="mock__h">Квартальный отчёт</div>
                <div className="mock__sub">DocFlow · документ A4 · автосохранение</div>
                <div className="mock__line mock__line--92" />
                <div className="mock__line mock__line--80" />
                <div className="mock__line mock__line--64" />
                <div className="mock__table">
                  <div className="mock__row">
                    <span className="mock__cell" />
                    <span className="mock__cell" />
                    <span className="mock__cell" />
                  </div>
                  <div className="mock__row">
                    <span className="mock__cell" />
                    <span className="mock__cell" />
                    <span className="mock__cell" />
                  </div>
                  <div className="mock__row">
                    <span className="mock__cell" />
                    <span className="mock__cell" />
                    <span className="mock__cell" />
                  </div>
                </div>
                <div className="mock__line mock__line--48" style={{ marginTop: 14 }} />
              </div>
              <span className="mock__badge">
                <Check size={13} /> Сохранено в браузере
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="l-wrap">
        <div className="l-stats">
          <div className="l-stat"><div className="l-stat__value">0 ₽</div><div className="l-stat__label">бесплатно навсегда</div></div>
          <div className="l-stat"><div className="l-stat__value">.docx</div><div className="l-stat__label">открытие и сохранение</div></div>
          <div className="l-stat"><div className="l-stat__value">0</div><div className="l-stat__label">регистраций и аккаунтов</div></div>
          <div className="l-stat"><div className="l-stat__value">1 клик</div><div className="l-stat__label">до начала работы</div></div>
        </div>
      </div>

      <section className="l-section" id="features">
        <div className="l-wrap">
          <div className="l-head">
            <span className="l-kicker">Возможности</span>
            <h2>Всё, что нужно для рабочего документа</h2>
            <p>
              Не демонстрация кнопок: каждая функция работает и сохраняется
              в файл. Без «скоро», «в разработке» и мёртвых меню.
            </p>
          </div>
          <div className="l-grid">
            {FEATURES.map((feature) => (
              <article className="l-card" key={feature.title}>
                <span className="l-card__icon">
                  <feature.icon size={17} />
                </span>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="l-section l-section--alt" id="limits">
        <div className="l-wrap">
          <div className="l-head">
            <span className="l-kicker">Честно</span>
            <h2>Чего здесь нет — и почему</h2>
            <p>
              Мы лучше скажем прямо, чем позволим узнать это в середине работы.
              Всё перечисленное требует серверной инфраструктуры.
            </p>
          </div>
          <div className="l-limits">
            <div className="l-limit">
              <AlertCircle size={17} />
              <div>
                <strong>Совместное редактирование</strong>
                <p>Нет аккаунтов и синхронизации: одновременно работать над одним файлом из разных браузеров нельзя.</p>
              </div>
            </div>
            <div className="l-limit">
              <AlertCircle size={17} />
              <div>
                <strong>Трекинг изменений и комментарии</strong>
                <p>Рецензирование требует серверной модели версий. В этой версии правки вносятся напрямую.</p>
              </div>
            </div>
            <div className="l-limit">
              <AlertCircle size={17} />
              <div>
                <strong>Сложная вёрстка Word</strong>
                <p>Колонтитулы, сноски и многоколоночный текст при импорте упрощаются: движок не воспроизводит весь OOXML.</p>
              </div>
            </div>
            <div className="l-limit">
              <AlertCircle size={17} />
              <div>
                <strong>Облачное хранилище</strong>
                <p>Документы живут в конкретном браузере. Очистка данных сайта удалит их — важное скачивайте в .docx.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="l-section">
        <div className="l-wrap">
          <div className="l-head">
            <span className="l-kicker">Как это работает</span>
            <h2>Три шага до готового документа</h2>
          </div>
          <div className="l-steps">
            {STEPS.map((step) => (
              <div className="l-step" key={step.number}>
                <span className="l-step__num">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="l-section l-section--alt">
        <div className="l-wrap l-seo">
          <div>
            <h2>Онлайн-редактор документов вместо установки Word</h2>
          </div>
          <div className="l-seo__body">
            <p>
              <strong>DocFlow</strong> — бесплатный онлайн-редактор документов
              в формате Word. Он открывается в браузере на компьютере, ноутбуке,
              планшете и телефоне: не нужно покупать офисный пакет, устанавливать
              программы или ждать загрузки обновлений.
            </p>
            <p>
              Чтобы <strong>открыть .docx в браузере</strong>, нажмите «Открыть .docx»
              в меню «Файл» и выберите документ. Текст, заголовки, списки, таблицы
              и изображения появятся на странице A4, где их можно править.
              Обратное сохранение — кнопка «Скачать .docx»: файл откроется
              в Microsoft Word, LibreOffice Writer или Google Документах.
            </p>
            <p>
              Редактор подходит для резюме, договоров, писем, заявлений, отчётов
              и учебных работ. Есть <strong>создание документа с нуля</strong>,
              форматирование текста, таблицы с объединением ячеек, картинки,
              ссылки, разрывы страниц, поиск и замена, счётчик слов, печать
              и <strong>сохранение в PDF</strong> через системный диалог.
            </p>
            <p>
              Документы хранятся локально в браузере через IndexedDB и
              автоматически сохраняются при наборе. Сервера нет: текст не
              отправляется в интернет, поэтому редактором можно пользоваться
              и для чувствительных черновиков. Это не официальный продукт
              Microsoft — независимый инструмент, совместимый с форматом .docx.
            </p>
            <p>
              <Link2 size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              Начните без регистрации: <a href="#/app">открыть редактор документов</a>.
            </p>
          </div>
        </div>
      </section>

      <section className="l-section" id="faq">
        <div className="l-wrap">
          <div className="l-head">
            <span className="l-kicker">Вопросы</span>
            <h2>Коротко о главном</h2>
          </div>
          <div className="l-faq">
            {FAQ.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="l-final">
        <div className="l-wrap">
          <h2>Откройте документ прямо сейчас</h2>
          <p>Без регистрации, установки и оплаты. Редактор запускается за секунду.</p>
          <a className="btn" href="#/app">
            Начать работу <ArrowRight size={16} />
          </a>
        </div>
      </section>

      <footer className="l-foot">
        <div className="l-wrap l-foot__inner">
          <a className="brand" href="#/" aria-label="DocFlow — на главную">
            <span className="brand__mark" aria-hidden="true">D</span>
            <span className="brand__name">DocFlow</span>
          </a>
          <span>© 2026 · Бесплатный редактор документов .docx</span>
          <div className="l-foot__links">
            <a href="#features">Возможности</a>
            <a href="#limits">Ограничения</a>
            <a href="#/app">Редактор</a>
            <a href="https://github.com/Erzkanzler2k/docx-editor" target="_blank" rel="noopener noreferrer">
              Исходный код
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
