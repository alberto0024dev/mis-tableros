import clsx from 'clsx';
import { dismissToast, useToasts } from './toastStore';
import styles from './ToastHost.module.css';

/** Muestra los avisos. Se monta una sola vez, en App. */
export function ToastHost() {
  const toasts = useToasts();
  return (
    <div className={styles.host} aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.kind === 'error' ? 'alert' : 'status'}
          className={clsx(styles.toast, t.kind === 'error' && styles.error)}
        >
          <span>{t.message}</span>
          <button
            type="button"
            className={styles.close}
            aria-label="Cerrar aviso"
            onClick={() => dismissToast(t.id)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
