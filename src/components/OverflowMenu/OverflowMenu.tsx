import { useEffect, useId, useRef, useState } from 'react';
import clsx from 'clsx';
import styles from './OverflowMenu.module.css';

export type MenuItem = {
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  /** Acción destructiva: se muestra en rojo. */
  danger?: boolean;
};

type Props = {
  /** Texto accesible del botón (solo muestra "⋯"). */
  label: string;
  items: MenuItem[];
  className?: string;
  /** "overlay": botón translúcido para ponerlo sobre un color o una imagen. */
  tone?: 'default' | 'overlay';
};

/** Menú desplegable de acciones secundarias. Escape o clic fuera lo cierran. */
export function OverflowMenu({ label, items, className, tone = 'default' }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'Escape' && open) {
      setOpen(false);
      trigger.current?.focus();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    if (!open) {
      setOpen(true);
      return;
    }
    const buttons = Array.from(
      root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [],
    );
    if (buttons.length === 0) return;
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    buttons[(at + step + buttons.length) % buttons.length].focus();
  }

  return (
    <div ref={root} className={clsx(styles.root, className)} onKeyDown={onKeyDown}>
      <button
        ref={trigger}
        type="button"
        className={clsx(styles.trigger, tone === 'overlay' && styles.overlay)}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>
      {open && (
        <div id={menuId} role="menu" aria-label={label} className={styles.menu}>
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className={clsx(styles.item, item.danger && styles.danger)}
              disabled={item.disabled}
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
