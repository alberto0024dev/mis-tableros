import { useEffect, useRef } from 'react';
import styles from './ImageViewer.module.css';

type Props = {
  src: string;
  alt: string;
  onClose: () => void;
};

/**
 * Visor a pantalla completa con fondo oscuro. Usa el <dialog> nativo: se cierra
 * con Escape, y también con un clic fuera de la imagen o en el botón.
 */
export function ImageViewer({ src, alt, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal(); // el if evita error en StrictMode
  }, []);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-label="Imagen ampliada"
      onClose={onClose} // Escape
      onClick={(e) => {
        e.stopPropagation(); // no seleccionar/mover el nodo que hay debajo
        if ((e.target as HTMLElement).tagName !== 'IMG') onClose();
      }}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      <img className={styles.image} src={src} alt={alt} draggable={false} />
      <button type="button" className={styles.close} aria-label="Cerrar" onClick={onClose}>
        ×
      </button>
    </dialog>
  );
}
