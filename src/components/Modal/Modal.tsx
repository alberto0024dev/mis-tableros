import { useEffect, useId, useRef, type ReactNode } from 'react';
import styles from './Modal.module.css';

type Props = {
  title: string;
  onClose: () => void;
  children: ReactNode;
};

/**
 * Diálogo modal con el <dialog> nativo: atrapa el foco, se cierra con Escape
 * y bloquea el resto de la página. Se monta solo mientras está abierto.
 * El elemento con data-autofocus recibe el foco al abrir; si no hay, el primero.
 */
export function Modal({ title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // El if evita un error al montarse dos veces (StrictMode en desarrollo).
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    // Sin limpieza: al desmontarse, el navegador cierra el diálogo solo, y
    // llamar a close() aquí dispararía onClose sin que el usuario lo pidiera.
  }, []);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={titleId}
      onClose={onClose} // se dispara con Escape
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // clic en el fondo
      }}
    >
      <div className={styles.content}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
