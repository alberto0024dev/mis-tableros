import type { SaveStatus } from './useBoardPersistence';
import styles from './SaveIndicator.module.css';

const LABELS: Record<SaveStatus, string> = {
  idle: '',
  pending: 'Guardando…',
  saving: 'Guardando…',
  saved: 'Guardado',
  error: 'Error al guardar',
};

/** Indicador discreto del estado de guardado, para la cabecera. */
export function SaveIndicator({ status }: { status: SaveStatus }) {
  return (
    <span
      role="status"
      aria-live="polite"
      className={status === 'error' ? styles.error : styles.indicator}
    >
      {LABELS[status]}
    </span>
  );
}
