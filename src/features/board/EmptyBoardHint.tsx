import styles from './EmptyBoardHint.module.css';

/** Guía para empezar, visible solo mientras el tablero no tiene ningún elemento. */
export function EmptyBoardHint() {
  return (
    <div className={styles.hint} role="status">
      <h2 className={styles.title}>Este tablero está vacío</h2>
      <p className={styles.text}>
        Pega una imagen o un enlace (<kbd>Ctrl</kbd> + <kbd>V</kbd>), añade una nota desde la barra
        de herramientas o arrastra un archivo aquí.
      </p>
    </div>
  );
}
