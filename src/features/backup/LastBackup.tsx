import { formatDateTime } from '../../utils/formatDateTime';
import styles from './LastBackup.module.css';

/** Recordatorio discreto de cuándo se exportó la última copia de seguridad. */
export function LastBackup({ at }: { at: number | undefined }) {
  return (
    <span className={at ? styles.text : styles.missing} title="Última copia de seguridad (ZIP)">
      {at ? `Última copia: ${formatDateTime(at)}` : 'Sin copia de seguridad'}
    </span>
  );
}
