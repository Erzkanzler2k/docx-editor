import { useCallback, useEffect, useRef, useState } from 'react';
import { Editor } from '@tiptap/core';
import { useEditor } from '@tiptap/react';
import { AppBar, type SaveState } from '../components/AppBar';
import { EditorPane, type MarginPreset } from '../components/EditorPane';
import { FindBar } from '../components/FindBar';
import { EditorContextMenu } from '../components/EditorContextMenu';
import { Modal } from '../components/Modal';
import { Ribbon } from '../components/Ribbon';
import { Sidebar } from '../components/Sidebar';
import { StatusBar } from '../components/StatusBar';
import { useToast } from '../components/Toasts';
import { buildExtensions } from '../editor/extensions';
import { useEditorTick, useTheme } from '../lib/hooks';
import { clamp, docxFileName, stripExtension } from '../lib/utils';
import {
  isMarginPreset,
  isOrientation,
  pageWidth,
  printMarginCss,
  type Orientation,
} from '../lib/page';
import { matchShortcut } from '../lib/shortcuts';
import { countWords, documentText } from '../lib/text';
import { selectedContent } from '../lib/selection';
import { printWithPagedJs } from '../print/pagedPrint';
import {
  DEFAULT_HEADER_SETTINGS,
  loadHeaderSettings,
  saveHeaderSettings,
  type HeaderSettings,
} from '../lib/headers';
import {
  FONTS,
  PT_SIZES,
  parseDocDefaults,
  type DocDefaults,
} from '../lib/fonts';
import { TEMPLATES, templateContent, type DocTemplate } from '../templates';
import { downloadBlob } from '../io/download';
import { exportHtml } from '../io/exportHtml';
import { jsonToHtml } from '../io/jsonToHtml';
import { backupFileName, buildBackup, parseBackup } from '../io/backup';
import {
  clearVersions,
  listVersions,
  saveVersion,
  type VersionRecord,
} from '../store/versions';
import {
  createDocument,
  deleteDocument,
  duplicateDocument,
  emptyDocument,
  getDocument,
  listDocuments,
  renameDocument,
  saveDocument,
  type DocRecord,
} from '../store/documents';

const MARGINS_KEY = 'docflow:margins';
const ORIENTATION_KEY = 'docflow:orientation';
const SNAPSHOT_INTERVAL = 2 * 60 * 1000;
const DEFAULTS_KEY = 'docflow:defaults';

function normalizeUrl(input: string): string {
  const value = input.trim();
  if (!value) return '';
  if (/^javascript:/i.test(value)) return '';
  if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
  if (value.startsWith('//')) return `https:${value}`;
  if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(value)) return `https://${value}`;
  return value;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Не удалось прочитать файл'));
    reader.readAsDataURL(file);
  });
}

export function Workspace() {
  const toast = useToast();
  const [theme, toggleTheme] = useTheme();

  const [documents, setDocuments] = useState<DocRecord[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [editorReady, setEditorReady] = useState(false);
  const [title, setTitle] = useState('Без названия');
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [search, setSearch] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [findSeed, setFindSeed] = useState('');
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [margins, setMargins] = useState<MarginPreset>(() => {
    const stored = localStorage.getItem(MARGINS_KEY);
    return stored && isMarginPreset(stored) ? stored : 'normal';
  });

  const [orientation, setOrientation] = useState<Orientation>(() => {
    const stored = localStorage.getItem(ORIENTATION_KEY);
    return stored && isOrientation(stored) ? stored : 'portrait';
  });

  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');
  const [linkHasSelection, setLinkHasSelection] = useState(false);

  const [renameTarget, setRenameTarget] = useState<DocRecord | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DocRecord | null>(null);
  const [imageAltOpen, setImageAltOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [headersOpen, setHeadersOpen] = useState(false);
  const [headersByDoc, setHeadersByDoc] = useState<Record<string, HeaderSettings>>({});
  const [defaults, setDefaults] = useState<DocDefaults>(() =>
    parseDocDefaults(localStorage.getItem(DEFAULTS_KEY)),
  );
  const [historyItems, setHistoryItems] = useState<VersionRecord[]>([]);
  const [imageAltValue, setImageAltValue] = useState('');

  const currentIdRef = useRef<string | null>(null);
  const titleRef = useRef(title);
  const lastSnapshotRef = useRef<Record<string, number>>({});
  const pendingFindRef = useRef<string | null>(null);
  const editorRef = useRef<Editor | null>(null);
  const saveTimer = useRef<number | undefined>(undefined);
  const titleTimer = useRef<number | undefined>(undefined);
  const docxInput = useRef<HTMLInputElement | null>(null);
  const imageInput = useRef<HTMLInputElement | null>(null);
  const backupInput = useRef<HTMLInputElement | null>(null);
  const persistRef = useRef<() => Promise<void>>(async () => {});

  const refreshList = useCallback(async () => {
    setDocuments(await listDocuments());
  }, []);

  const persist = useCallback(async () => {
    const id = currentIdRef.current;
    const instance = editorRef.current;
    if (!id || !instance) return;
    setSaveState('saving');
    try {
      const content = instance.getJSON();
      await saveDocument(id, { content });

      const now = Date.now();
      if (now - (lastSnapshotRef.current[id] ?? 0) >= SNAPSHOT_INTERVAL) {
        lastSnapshotRef.current[id] = now;
        await saveVersion(id, titleRef.current, content);
      }

      setSaveState('saved');
      await refreshList();
    } catch {
      setSaveState('dirty');
      toast('Не удалось сохранить документ', 'error');
    }
  }, [refreshList, toast]);

  useEffect(() => {
    persistRef.current = persist;
  }, [persist]);

  useEffect(() => {
    titleRef.current = title;
  }, [title]);

  const scheduleSave = useCallback(() => {
    setSaveState('dirty');
    if (saveTimer.current !== undefined) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      saveTimer.current = undefined;
      void persistRef.current();
    }, 800);
  }, []);

  const scheduleSaveRef = useRef(scheduleSave);
  useEffect(() => {
    scheduleSaveRef.current = scheduleSave;
  }, [scheduleSave]);

  const editor = useEditor({
    extensions: buildExtensions(),
    content: emptyDocument(),
    autofocus: false,
    // С lazy-загрузкой редактор монтируется после Suspense: создаём его
    // только когда DOM уже готов, иначе Tiptap обращается к отсутствующему view.
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'tiptap',
        spellcheck: 'true',
        'aria-label': 'Текст документа',
      },
      handlePaste: (_view, event) => {
        const items = event.clipboardData?.items;
        if (!items) return false;
        for (const item of Array.from(items)) {
          if (item.type.startsWith('image/')) {
            const file = item.getAsFile();
            if (file) {
              void readFileAsDataUrl(file).then((src) => {
                editorRef.current?.chain().focus().setImage({ src }).run();
              });
              return true;
            }
          }
        }
        return false;
      },
    },
    onUpdate: () => {
      scheduleSaveRef.current();
    },
  });

  useEffect(() => {
    editorRef.current = editor;
    if (!editor) {
      setEditorReady(false);
      return;
    }
    // Первый кадр после монтирования: к этому моменту view уже существует.
    const frame = window.requestAnimationFrame(() => setEditorReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, [editor]);

  // Перетаскивание картинок: слушаем в capture-фазе, чтобы ProseMirror
  // не успел обработать drop по-своему.
  useEffect(() => {
    if (!editor) return;
    const dom = editor.view.dom as HTMLElement;

    const onDrop = (event: DragEvent) => {
      const files = Array.from(event.dataTransfer?.files ?? []).filter((file) =>
        file.type.startsWith('image/'),
      );
      const file = files[0];
      if (!file) return;

      event.preventDefault();
      event.stopPropagation();

      const coords = editor.view.posAtCoords({ left: event.clientX, top: event.clientY });
      const pos = coords?.pos ?? editor.state.selection.from;

      void readFileAsDataUrl(file).then((src) => {
        editor
          .chain()
          .focus()
          .insertContentAt(pos, { type: 'image', attrs: { src, alt: file.name } })
          .run();
      });
    };

    dom.addEventListener('drop', onDrop, true);
    return () => dom.removeEventListener('drop', onDrop, true);
  }, [editor]);

  const tick = useEditorTick(editor);

  // Первичная загрузка списка документов.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const list = await listDocuments();
      if (cancelled) return;
      if (list.length > 0) {
        setDocuments(list);
        currentIdRef.current = list[0]?.id ?? null;
        setCurrentId(list[0]?.id ?? null);
        setSidebarOpen(false);
      } else {
        const created = await createDocument();
        if (cancelled) return;
        setDocuments([created]);
        currentIdRef.current = created.id;
        setCurrentId(created.id);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Загрузка содержимого при переключении документа.
  useEffect(() => {
    if (!editor || !currentId || !editorReady) return;
    let cancelled = false;
    void (async () => {
      const record = await getDocument(currentId);
      if (cancelled || !record) return;
      editor.commands.setContent(record.content, { emitUpdate: false });
      editor.commands.clearSearch();
      setTitle(record.title);
      setSaveState('saved');

      const pending = pendingFindRef.current;
      if (pending) {
        pendingFindRef.current = null;
        editor.commands.setSearchQuery(pending);
        editor.commands.findNext();
        setFindSeed(pending);
        setFindOpen(true);
      }

      const versions = await listVersions(currentId);
      if (versions.length === 0) {
        await saveVersion(currentId, record.title, record.content);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [editor, editorReady, currentId]);

  useEffect(() => {
    localStorage.setItem(DEFAULTS_KEY, JSON.stringify(defaults));
  }, [defaults]);

  useEffect(() => {
    if (!currentId) return;
    setHeadersByDoc((prev) =>
      prev[currentId] ? prev : { ...prev, [currentId]: loadHeaderSettings(currentId) },
    );
  }, [currentId]);

  useEffect(() => {
    if (currentId && headersByDoc[currentId]) {
      saveHeaderSettings(currentId, headersByDoc[currentId]);
    }
  }, [currentId, headersByDoc]);

  const headerSettings =
    (currentId ? headersByDoc[currentId] : undefined) ?? DEFAULT_HEADER_SETTINGS;

  const patchHeaders = useCallback(
    (patch: Partial<HeaderSettings>) => {
      const id = currentIdRef.current;
      if (!id) return;
      setHeadersByDoc((prev) => ({
        ...prev,
        [id]: { ...(prev[id] ?? DEFAULT_HEADER_SETTINGS), ...patch },
      }));
    },
    [],
  );

  useEffect(() => {
    localStorage.setItem(MARGINS_KEY, margins);

    let style = document.getElementById('print-margin') as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement('style');
      style.id = 'print-margin';
      document.head.appendChild(style);
    }
    style.textContent = printMarginCss(margins, orientation);
    localStorage.setItem(ORIENTATION_KEY, orientation);
  }, [margins, orientation]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') void persistRef.current();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const flush = useCallback(async () => {
    if (saveTimer.current !== undefined) {
      window.clearTimeout(saveTimer.current);
      saveTimer.current = undefined;
    }
    await persistRef.current();
  }, []);

  const selectDocument = useCallback(
    async (id: string, query?: string) => {
      if (id === currentIdRef.current) {
        setSidebarOpen(false);
        if (query) {
          editorRef.current?.commands.setSearchQuery(query);
          editorRef.current?.commands.findNext();
          setFindSeed(query);
          setFindOpen(true);
        }
        return;
      }
      await flush();
      pendingFindRef.current = query ?? null;
      currentIdRef.current = id;
      setCurrentId(id);
      setSidebarOpen(false);
    },
    [flush],
  );

  const createNew = useCallback(async () => {
    await flush();
    const created = await createDocument();
    await refreshList();
    currentIdRef.current = created.id;
    setCurrentId(created.id);
    setTitle(created.title);
    setSidebarOpen(false);
    toast('Создан новый документ');
  }, [flush, refreshList, toast]);

  const createFromTemplate = useCallback(
    async (template: DocTemplate) => {
      await flush();
      const created = await createDocument({
        title: template.title,
        content: templateContent(template),
      });
      await refreshList();
      currentIdRef.current = created.id;
      setCurrentId(created.id);
      setTitle(created.title);
      setTemplatesOpen(false);
      setSidebarOpen(false);
      toast(`Создан документ «${template.title}»`);
    },
    [flush, refreshList, toast],
  );

  const onTitleChange = useCallback(
    (value: string) => {
      setTitle(value);
      setSaveState('dirty');
      if (titleTimer.current !== undefined) window.clearTimeout(titleTimer.current);
      titleTimer.current = window.setTimeout(() => {
        titleTimer.current = undefined;
        const id = currentIdRef.current;
        if (!id) return;
        void renameDocument(id, value).then(async () => {
          setSaveState('saved');
          await refreshList();
        });
      }, 450);
    },
    [refreshList],
  );

  const saveDocx = useCallback(async () => {
    if (!editor) return;
    try {
      await flush();
      const { exportDocx } = await import('../io/exportDocx');
      const blob = await exportDocx(editor.getJSON(), title, {
        margins,
        orientation,
        defaultFont: defaults.fontFamily,
        defaultSizePt: defaults.fontSizePt,
        headerText: headerSettings.header,
        footerText: headerSettings.footer,
        pageNumbers: headerSettings.pageNumbers,
      });
      downloadBlob(blob, docxFileName(title));
      toast('Файл .docx скачан');
    } catch {
      toast('Не удалось собрать .docx', 'error');
    }
  }, [defaults, editor, flush, headerSettings, margins, orientation, title, toast]);

  const exportBackup = useCallback(async () => {
    try {
      const documents = await listDocuments();
      const payload = buildBackup(documents);
      downloadBlob(
        new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
        backupFileName(),
      );
      toast(`Резервная копия: ${documents.length} документов`);
    } catch {
      toast('Не удалось собрать резервную копию', 'error');
    }
  }, [toast]);

  const restoreBackup = useCallback(
    async (file: File) => {
      if (file.size > 30 * 1024 * 1024) {
        toast('Файл копии больше 30 МБ', 'error');
        return;
      }
      try {
        const documents = parseBackup(await file.text());
        await flush();
        let firstId: string | null = null;
        for (const document of documents) {
          const created = await createDocument({
            title: document.title,
            content: document.content,
          });
          firstId ??= created.id;
        }
        await refreshList();
        if (firstId) {
          currentIdRef.current = firstId;
          setCurrentId(firstId);
        }
        setSidebarOpen(false);
        toast(`Восстановлено документов: ${documents.length}`);
      } catch (error) {
        toast(error instanceof Error ? error.message : 'Не удалось восстановить копию', 'error');
      }
    },
    [flush, refreshList, toast],
  );

  const printDocument = useCallback(async () => {
    if (!editor) return;
    try {
      await printWithPagedJs({
        html: editor.getHTML(),
        margins,
        orientation,
        defaults,
        header: headerSettings.header,
        footer: headerSettings.footer,
        pageNumbers: headerSettings.pageNumbers,
      });
    } catch (error) {
      console.error('[print] pagination failed', error);
      toast('Не удалось разбить на страницы — печатаю как есть', 'error');
      window.print();
    }
  }, [defaults, editor, headerSettings, margins, orientation, toast]);

  const exportSelection = useCallback(async () => {
    if (!editor) return;
    const content = selectedContent(editor);
    if (!content) {
      toast('Сначала выделите фрагмент текста', 'error');
      return;
    }
    try {
      const { exportDocx } = await import('../io/exportDocx');
      const name = `${title} — фрагмент`;
      const blob = await exportDocx(content, name, {
        margins,
        orientation,
        defaultFont: defaults.fontFamily,
        defaultSizePt: defaults.fontSizePt,
        headerText: headerSettings.header,
        footerText: headerSettings.footer,
        pageNumbers: headerSettings.pageNumbers,
      });
      downloadBlob(blob, docxFileName(name));
      toast('Фрагмент скачан в .docx');
    } catch {
      toast('Не удалось сохранить фрагмент', 'error');
    }
  }, [defaults, editor, headerSettings, margins, orientation, title, toast]);

  const exportHtmlFile = useCallback(() => {
    if (!editor) return;
    const html = exportHtml(jsonToHtml(editor.getJSON()), title);
    downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), `${title || 'Документ'}.html`);
    toast('HTML-файл скачан');
  }, [editor, title, toast]);

  const handleDocxFile = useCallback(
    async (file: File) => {
      try {
        const { importDocx } = await import('../io/importDocx');
        const { html, warnings } = await importDocx(file);
        const temporary = new Editor({ extensions: buildExtensions(), content: html });
        const content = temporary.getJSON();
        temporary.destroy();

        await flush();
        const created = await createDocument({
          title: stripExtension(file.name),
          content,
        });
        await refreshList();
        currentIdRef.current = created.id;
        setCurrentId(created.id);
        setTitle(created.title);
        toast(
          warnings.length > 0
            ? `Документ открыт. Замечаний конвертера: ${warnings.length}`
            : 'Документ .docx открыт',
        );
      } catch {
        toast('Не удалось открыть .docx. Проверьте, что это документ Word.', 'error');
      }
    },
    [flush, refreshList, toast],
  );

  const insertImageFile = useCallback(
    async (file: File) => {
      try {
        const src = await readFileAsDataUrl(file);
        editorRef.current?.chain().focus().setImage({ src, alt: file.name }).run();
      } catch {
        toast('Не удалось вставить изображение', 'error');
      }
    },
    [toast],
  );

  const openAltDialog = useCallback(() => {
    if (!editor) return;
    setImageAltValue(String(editor.getAttributes('image').alt ?? ''));
    setImageAltOpen(true);
  }, [editor]);

  const applyAlt = useCallback(() => {
    editor?.chain().focus().updateAttributes('image', { alt: imageAltValue.trim() }).run();
    setImageAltOpen(false);
  }, [editor, imageAltValue]);

  const openLinkDialog = useCallback(() => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const selected = editor.state.doc.textBetween(from, to, ' ');
    setLinkText(selected);
    setLinkHasSelection(Boolean(selected));
    setLinkUrl(String(editor.getAttributes('link').href ?? ''));
    setLinkOpen(true);
  }, [editor]);

  const applyLink = useCallback(() => {
    if (!editor) return;
    const url = normalizeUrl(linkUrl);
    if (!url) {
      toast('Введите корректный адрес ссылки', 'error');
      return;
    }
    if (linkHasSelection) {
      editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
    } else {
      editor
        .chain()
        .focus()
        .insertContent({
          type: 'text',
          text: linkText.trim() || url,
          marks: [{ type: 'link', attrs: { href: url } }],
        })
        .run();
    }
    setLinkOpen(false);
    toast('Ссылка добавлена');
  }, [editor, linkHasSelection, linkText, linkUrl, toast]);

  const fitWidth = useCallback(() => {
    const canvas = document.querySelector<HTMLElement>('.canvas');
    const available = (canvas?.clientWidth ?? 900) - 52;
    const width = pageWidth(orientation);
    setZoom(clamp(Math.round((available / width) * 100) / 100, 0.5, 2));
  }, [orientation]);

  // Горячие клавиши приложения.
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const action = matchShortcut(event);
      if (!action) return;

      const element = event.target instanceof Element ? event.target : null;
      const inField =
        Boolean(element?.closest('input, textarea, select')) &&
        !element?.closest('.ProseMirror');
      if (inField && action !== 'find' && action !== 'save') return;

      event.preventDefault();

      switch (action) {
        case 'find':
          setFindOpen(true);
          break;
        case 'save':
          void saveDocx();
          break;
        case 'open':
          docxInput.current?.click();
          break;
        case 'link':
          openLinkDialog();
          break;
        case 'pageBreak':
          editor?.chain().focus().setPageBreak().run();
          break;
        case 'h1':
          editor?.chain().focus().setHeading({ level: 1 }).run();
          break;
        case 'h2':
          editor?.chain().focus().setHeading({ level: 2 }).run();
          break;
        case 'h3':
          editor?.chain().focus().setHeading({ level: 3 }).run();
          break;
        case 'h4':
          editor?.chain().focus().setHeading({ level: 4 }).run();
          break;
        case 'paragraph':
          editor?.chain().focus().setParagraph().run();
          break;
        case 'bulletList':
          editor?.chain().focus().toggleBulletList().run();
          break;
        case 'orderedList':
          editor?.chain().focus().toggleOrderedList().run();
          break;
        case 'alignLeft':
          editor?.chain().focus().setTextAlign('left').run();
          break;
        case 'alignCenter':
          editor?.chain().focus().setTextAlign('center').run();
          break;
        case 'alignRight':
          editor?.chain().focus().setTextAlign('right').run();
          break;
        case 'alignJustify':
          editor?.chain().focus().setTextAlign('justify').run();
          break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [editor, openLinkDialog, saveDocx]);

  const onDeleteConfirm = useCallback(async () => {
    if (!deleteTarget) return;
    const removedId = deleteTarget.id;
    setDeleteTarget(null);
    await deleteDocument(removedId);
    await clearVersions(removedId);
    let list = await listDocuments();
    if (list.length === 0) {
      const created = await createDocument();
      list = [created];
    }
    setDocuments(list);
    if (removedId === currentIdRef.current) {
      const next = list[0];
      if (next) {
        currentIdRef.current = next.id;
        setCurrentId(next.id);
      }
    }
    toast('Документ удалён');
  }, [deleteTarget, toast]);

  const openHistory = useCallback(async () => {
    const id = currentIdRef.current;
    if (!id) return;
    setHistoryItems(await listVersions(id));
    setHistoryOpen(true);
  }, []);

  const restoreVersion = useCallback(
    async (version: VersionRecord) => {
      const id = currentIdRef.current;
      if (!id || !editor) return;
      await saveVersion(id, titleRef.current, editor.getJSON());
      editor.commands.setContent(version.content, { emitUpdate: false });
      await saveDocument(id, { content: version.content });
      lastSnapshotRef.current[id] = Date.now();
      setHistoryOpen(false);
      toast('Версия восстановлена');
    },
    [editor, toast],
  );

  const onDuplicate = useCallback(
    async (doc: DocRecord) => {
      await duplicateDocument(doc.id);
      await refreshList();
      toast('Создана копия документа');
    },
    [refreshList, toast],
  );

  const onRenameSubmit = useCallback(async () => {
    if (!renameTarget) return;
    const updated = await renameDocument(renameTarget.id, renameValue);
    setRenameTarget(null);
    await refreshList();
    if (updated.id === currentIdRef.current) setTitle(updated.title);
    toast('Документ переименован');
  }, [refreshList, renameTarget, renameValue, toast]);

  const words = editor?.storage.characterCount.words() ?? 0;
  const characters = editor?.storage.characterCount.characters() ?? 0;
  const selection = editor?.state.selection;
  const selectionWords =
    editor && selection && !selection.empty
      ? countWords(editor.state.doc.textBetween(selection.from, selection.to, ' '))
      : 0;
  const pages = (() => {
    if (!editor) return 1;
    const height = (editor.view.dom as HTMLElement).scrollHeight ?? 0;
    return Math.max(1, Math.ceil(height / 960));
  })();
  void tick;

  return (
    <div className="app" data-theme={theme}>
      <AppBar
        title={title}
        onTitleChange={onTitleChange}
        saveState={saveState}
        theme={theme}
        onToggleTheme={toggleTheme}
        onNew={() => void createNew()}
        onTemplates={() => setTemplatesOpen(true)}
        onOpenDocx={() => docxInput.current?.click()}
        onSaveDocx={() => void saveDocx()}
        onExportHtml={exportHtmlFile}
        onExportBackup={() => void exportBackup()}
        onRestoreBackup={() => backupInput.current?.click()}
        onHistory={() => void openHistory()}
        onSettings={() => setSettingsOpen(true)}
        onHeaders={() => setHeadersOpen(true)}
        onExportSelection={() => void exportSelection()}
        onPrint={() => void printDocument()}
        onToggleSidebar={() => setSidebarOpen((value) => !value)}
        onGoHome={() => setSidebarOpen(false)}
      />

      {editor && editorReady ? (
        <>
          <Ribbon
            editor={editor}
            onFind={() => setFindOpen(true)}
            onInsertImage={() => imageInput.current?.click()}
            onInsertLink={openLinkDialog}
            margins={margins}
            onMarginsChange={setMargins}
            zoom={zoom}
            onZoomChange={setZoom}
            onFitWidth={fitWidth}
            orientation={orientation}
            onOrientationChange={setOrientation}
          />

          <FindBar
            editor={editor}
            open={findOpen}
            onClose={() => setFindOpen(false)}
            initialQuery={findSeed}
          />

          <EditorContextMenu
            editor={editor}
            onLink={openLinkDialog}
            onFind={(query) => {
              setFindSeed(query);
              setFindOpen(true);
            }}
            onError={(message) => toast(message, 'error')}
          />

          <div className="workspace">
            <Sidebar
              documents={documents}
              currentId={currentId}
              search={search}
              onSearchChange={setSearch}
              onSelect={(id, query) => void selectDocument(id, query)}
              onCreate={() => void createNew()}
              onTemplates={() => setTemplatesOpen(true)}
              onImport={() => docxInput.current?.click()}
              onRename={(doc) => {
                setRenameTarget(doc);
                setRenameValue(doc.title);
              }}
              onDuplicate={(doc) => void onDuplicate(doc)}
              onDelete={(doc) => setDeleteTarget(doc)}
              open={sidebarOpen}
              onClose={() => setSidebarOpen(false)}
            />

            <EditorPane
              editor={editor}
              zoom={zoom}
              margins={margins}
              orientation={orientation}
              defaults={defaults}
              headers={headerSettings}
              onEditAlt={openAltDialog}
            />
          </div>

          <StatusBar
            words={words}
            characters={characters}
            selectionWords={selectionWords}
            pages={pages}
            zoom={zoom}
            onZoomChange={setZoom}
            saveState={saveState}
          />
        </>
      ) : (
        <div className="app-loading" role="status">
          Загружаем редактор…
        </div>
      )}

      <input
        ref={docxInput}
        type="file"
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleDocxFile(file);
          event.target.value = '';
        }}
      />
      <input
        ref={backupInput}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void restoreBackup(file);
          event.target.value = '';
        }}
      />
      <input
        ref={imageInput}
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void insertImageFile(file);
          event.target.value = '';
        }}
      />

      {linkOpen ? (
        <Modal
          title="Ссылка"
          onClose={() => setLinkOpen(false)}
          footer={
            <>
              {linkHasSelection || editor?.isActive('link') ? (
                <button
                  className="btn btn--danger"
                  onClick={() => {
                    editor?.chain().focus().unsetLink().run();
                    setLinkOpen(false);
                  }}
                >
                  Удалить ссылку
                </button>
              ) : null}
              <button className="btn" onClick={() => setLinkOpen(false)}>
                Отмена
              </button>
              <button className="btn btn--primary" onClick={applyLink}>
                Применить
              </button>
            </>
          }
        >
          <label className="field">
            <span className="field__label">Адрес</span>
            <input
              className="text-input"
              value={linkUrl}
              placeholder="https://example.com"
              onChange={(event) => setLinkUrl(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') applyLink();
              }}
            />
          </label>
          {!linkHasSelection ? (
            <label className="field">
              <span className="field__label">Текст ссылки (необязательно)</span>
              <input
                className="text-input"
                value={linkText}
                placeholder="Например: наш сайт"
                onChange={(event) => setLinkText(event.target.value)}
              />
            </label>
          ) : null}
        </Modal>
      ) : null}

      {renameTarget ? (
        <Modal
          title="Переименовать документ"
          onClose={() => setRenameTarget(null)}
          footer={
            <>
              <button className="btn" onClick={() => setRenameTarget(null)}>
                Отмена
              </button>
              <button className="btn btn--primary" onClick={() => void onRenameSubmit()}>
                Сохранить
              </button>
            </>
          }
        >
          <label className="field">
            <span className="field__label">Название</span>
            <input
              className="text-input"
              value={renameValue}
              maxLength={120}
              onChange={(event) => setRenameValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void onRenameSubmit();
              }}
            />
          </label>
        </Modal>
      ) : null}

      {imageAltOpen ? (
        <Modal
          title="Alt-текст изображения"
          onClose={() => setImageAltOpen(false)}
          footer={
            <>
              <button className="btn" onClick={() => setImageAltOpen(false)}>
                Отмена
              </button>
              <button className="btn btn--primary" onClick={applyAlt}>
                Сохранить
              </button>
            </>
          }
        >
          <label className="field">
            <span className="field__label">Описание</span>
            <input
              className="text-input"
              value={imageAltValue}
              maxLength={200}
              placeholder="Например: схема процесса согласования"
              onChange={(event) => setImageAltValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') applyAlt();
              }}
            />
          </label>
          <p className="modal__text">
            Alt-текст читают скринридеры и он сохраняется в .docx как описание изображения.
          </p>
        </Modal>
      ) : null}

      {headersOpen ? (
        <Modal
          title="Колонтитулы"
          onClose={() => setHeadersOpen(false)}
          footer={
            <button className="btn btn--primary" onClick={() => setHeadersOpen(false)}>
              Готово
            </button>
          }
        >
          <label className="field">
            <span className="field__label">Верхний колонтитул</span>
            <input
              className="text-input"
              value={headerSettings.header}
              maxLength={200}
              placeholder="Например: Отчёт за квартал"
              onChange={(event) => patchHeaders({ header: event.target.value })}
            />
          </label>
          <label className="field">
            <span className="field__label">Нижний колонтитул</span>
            <input
              className="text-input"
              value={headerSettings.footer}
              maxLength={200}
              placeholder="Например: ООО «Ромашка»"
              onChange={(event) => patchHeaders({ footer: event.target.value })}
            />
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={headerSettings.pageNumbers}
              onChange={(event) => patchHeaders({ pageNumbers: event.target.checked })}
            />
            <span>Номера страниц в .docx</span>
          </label>
          <p className="modal__text">
            Колонтитулы и номера страниц настоящие и в .docx, и при печати из браузера:
            перед печатью документ разбивается на страницы A4.
          </p>
        </Modal>
      ) : null}

      {settingsOpen ? (
        <Modal
          title="Шрифт по умолчанию"
          onClose={() => setSettingsOpen(false)}
          footer={
            <button className="btn btn--primary" onClick={() => setSettingsOpen(false)}>
              Готово
            </button>
          }
        >
          <p className="modal__text">
            Применяется к тексту без явного форматирования и к экспорту .docx.
          </p>
          <label className="field">
            <span className="field__label">Гарнитура</span>
            <select
              className="text-input"
              value={defaults.fontFamily}
              onChange={(event) =>
                setDefaults((value) => ({ ...value, fontFamily: event.target.value }))
              }
            >
              {FONTS.map((font) => (
                <option key={font} value={font}>
                  {font}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">Размер, пункты</span>
            <select
              className="text-input"
              value={defaults.fontSizePt}
              onChange={(event) =>
                setDefaults((value) => ({ ...value, fontSizePt: Number(event.target.value) }))
              }
            >
              {PT_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        </Modal>
      ) : null}

      {historyOpen ? (
        <Modal
          wide
          title="История версий"
          onClose={() => setHistoryOpen(false)}
          footer={
            <button className="btn" onClick={() => setHistoryOpen(false)}>
              Закрыть
            </button>
          }
        >
          {historyItems.length === 0 ? (
            <p className="modal__text">
              Версий пока нет. Копия создаётся при открытии документа и каждые две минуты
              работы — последние десять хранятся локально.
            </p>
          ) : (
            <div className="version-list">
              {historyItems.map((version) => (
                <div className="version-row" key={version.id}>
                  <div>
                    <span className="version-row__time">
                      {new Date(version.createdAt).toLocaleString('ru-RU', {
                        day: 'numeric',
                        month: 'long',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <span className="version-row__meta">
                      {countWords(documentText(version.content))} слов
                    </span>
                  </div>
                  <button className="btn" onClick={() => void restoreVersion(version)}>
                    Восстановить
                  </button>
                </div>
              ))}
            </div>
          )}
        </Modal>
      ) : null}

      {templatesOpen ? (
        <Modal
          wide
          title="Шаблоны документов"
          onClose={() => setTemplatesOpen(false)}
          footer={
            <button className="btn" onClick={() => setTemplatesOpen(false)}>
              Закрыть
            </button>
          }
        >
          <div className="template-grid">
            {TEMPLATES.map((template) => (
              <div className="template-card" key={template.id}>
                <div>
                  <h3>{template.title}</h3>
                  <p>{template.description}</p>
                </div>
                <button
                  className="btn btn--primary"
                  onClick={() => void createFromTemplate(template)}
                >
                  Создать
                </button>
              </div>
            ))}
          </div>
        </Modal>
      ) : null}

      {deleteTarget ? (
        <Modal
          title="Удалить документ?"
          onClose={() => setDeleteTarget(null)}
          footer={
            <>
              <button className="btn" onClick={() => setDeleteTarget(null)}>
                Отмена
              </button>
              <button className="btn btn--danger" onClick={() => void onDeleteConfirm()}>
                Удалить
              </button>
            </>
          }
        >
          <p className="modal__text">
            «{deleteTarget.title}» будет удалён из этого браузера. Действие нельзя отменить.
          </p>
        </Modal>
      ) : null}
    </div>
  );
}
