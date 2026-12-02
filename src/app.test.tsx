import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { __resetDbForTests } from './store/documents';

function setRoute(hash: string) {
  window.location.hash = hash;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

describe('приложение', () => {
  beforeEach(async () => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    await __resetDbForTests();
  });

  afterEach(() => {
    cleanup();
  });

  it('на главной рендерится лендинг с заголовком и призывом', async () => {
    setRoute('#/');
    render(<App />);

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /Документы Word/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Открыть редактор').length).toBeGreaterThan(0);
    expect(screen.getByText(/Чего здесь нет — и почему/)).toBeInTheDocument();
  });

  it('по адресу #/app открывается редактор с лентой и листом A4', async () => {
    setRoute('#/app');
    render(<App />);

    expect(await screen.findByRole('tab', { name: 'Главная' })).toBeInTheDocument();
    expect(screen.getByLabelText('Название документа')).toBeInTheDocument();
    await waitFor(() => {
      expect(document.querySelector('.ProseMirror')).not.toBeNull();
    });
    expect(screen.getByRole('tab', { name: 'Вставка' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Макет' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Вид' })).toBeInTheDocument();
  });

  it('создаёт второй документ и показывает его в списке', async () => {
    setRoute('#/app');
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('tab', { name: 'Главная' });
    await waitFor(() => {
      expect(screen.getByText(/Документы · 1/)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Новый документ' }));

    await waitFor(() => {
      expect(screen.getByText(/Документы · 2/)).toBeInTheDocument();
    });
  });

  it('создаёт документ из шаблона резюме', async () => {
    setRoute('#/app');
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('tab', { name: 'Главная' });
    await waitFor(() => {
      expect(screen.getByText(/Документы · 1/)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Шаблоны' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Резюме')).toBeInTheDocument();

    const card = within(dialog).getByText('Резюме').closest('.template-card');
    expect(card).not.toBeNull();
    await user.click(within(card as HTMLElement).getByRole('button', { name: 'Создать' }));

    await waitFor(() => {
      expect(screen.getByText(/Документы · 2/)).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(document.querySelector('.ProseMirror')?.textContent).toContain('Иван Петров');
    });
  });

  it('открывает историю версий и показывает точку восстановления', async () => {
    setRoute('#/app');
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('tab', { name: 'Главная' });
    await waitFor(() => {
      expect(screen.getByText(/Документы · 1/)).toBeInTheDocument();
    });

    await user.click(document.querySelector('.appbar__file') as HTMLElement);
    await user.click(screen.getByRole('button', { name: 'История версий' }));

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('История версий');
    await waitFor(() => {
      expect(within(dialog).getByRole('button', { name: 'Восстановить' })).toBeInTheDocument();
    });
  });

  it('Ctrl+Enter вставляет разрыв страницы', async () => {
    setRoute('#/app');
    render(<App />);

    await screen.findByRole('tab', { name: 'Главная' });
    await waitFor(() => {
      expect(document.querySelector('.ProseMirror')).not.toBeNull();
    });

    fireEvent.keyDown(window, { key: 'Enter', code: 'Enter', ctrlKey: true });

    await waitFor(() => {
      expect(document.querySelector('.page-break')).not.toBeNull();
    });
  });

  it('переключает тёмную тему', async () => {
    setRoute('#/app');
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('tab', { name: 'Главная' });
    await user.click(screen.getByRole('button', { name: 'Включить тёмную тему' }));

    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe('dark');
    });
  });
});
