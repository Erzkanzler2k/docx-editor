import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

interface DropdownProps {
  trigger: ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  align?: 'left' | 'right';
  ariaLabel?: string;
}

/**
 * Меню рендерится в портал: иначе лента с overflow-x обрезает поповеры.
 */
export function Dropdown({ trigger, children, align = 'left', ariaLabel }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState({ top: 0, left: 0 });
  const [style, setStyle] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const updateAnchor = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setAnchor({ top: rect.bottom + 6, left: align === 'right' ? rect.right : rect.left });
  }, [align]);

  const toggle = () => {
    if (!open) updateAnchor();
    setOpen((value) => !value);
  };

  useLayoutEffect(() => {
    if (!open || !panelRef.current) return;
    const rect = panelRef.current.getBoundingClientRect();
    const pad = 8;
    let left = align === 'right' ? anchor.left - rect.width : anchor.left;
    if (left + rect.width > window.innerWidth - pad) left = window.innerWidth - pad - rect.width;
    if (left < pad) left = pad;
    let top = anchor.top;
    if (top + rect.height > window.innerHeight - pad) {
      top = Math.max(pad, anchor.top - rect.height - 48);
    }
    setStyle({ top, left });
  }, [open, anchor, align]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const onViewportChange = () => setOpen(false);

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [open]);

  const close = useCallback(() => setOpen(false), []);

  return (
    <div className="dd" ref={triggerRef}>
      <div
        role="button"
        tabIndex={-1}
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        className="dd__trigger"
        onClick={toggle}
      >
        {trigger}
      </div>
      {open
        ? createPortal(
            <div
              ref={panelRef}
              className="popover popover--portal"
              role="menu"
              style={style}
              onClick={(event) => {
                const target = event.target as HTMLElement;
                if (target.closest('[data-menu-item]')) close();
              }}
            >
              {typeof children === 'function' ? children(close) : children}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
