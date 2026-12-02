import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  initialFocus?: boolean;
  wide?: boolean;
}

export function Modal({
  title,
  onClose,
  children,
  footer,
  initialFocus = true,
  wide = false,
}: ModalProps) {
  const panel = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    if (initialFocus) {
      const focusable = panel.current?.querySelector<HTMLElement>(
        'input, textarea, select, button:not([data-skip-focus])',
      );
      focusable?.focus();
    }
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, initialFocus]);

  return (
    <div
      className="overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={`modal ${wide ? 'modal--wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} ref={panel}>
        <div className="modal__head">
          <h2 className="modal__title">{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Закрыть" data-skip-focus>
            <X size={16} />
          </button>
        </div>
        <div className="modal__body">{children}</div>
        {footer ? <div className="modal__foot">{footer}</div> : null}
      </div>
    </div>
  );
}
