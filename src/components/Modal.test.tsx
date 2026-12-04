import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';

describe('модальное окно', () => {
  it('держит фокус внутри и зацикливает Tab', async () => {
    const user = userEvent.setup();
    render(
      <Modal
        title="Тест"
        onClose={vi.fn()}
        footer={<button>Готово</button>}
      >
        <input aria-label="Поле" />
      </Modal>,
    );

    const field = screen.getByLabelText('Поле');
    expect(field).toHaveFocus();

    const done = screen.getByRole('button', { name: 'Готово' });
    done.focus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Закрыть' })).toHaveFocus();

    await user.tab({ shift: true });
    expect(done).toHaveFocus();
  });
});
