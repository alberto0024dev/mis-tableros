/**
 * El tablero abierto registra aquí su función de "guardar ya lo pendiente", para
 * que otras partes de la app (p. ej. exportar) puedan forzarla y esperar a que
 * termine antes de leer la base de datos.
 */
let current: (() => Promise<void>) | null = null;

/** Devuelve la función para anular el registro (úsala como cleanup de un efecto). */
export function registerBoardFlush(flush: () => Promise<void>): () => void {
  current = flush;
  return () => {
    if (current === flush) current = null;
  };
}

/** Guarda ya los cambios pendientes del tablero abierto (si hay uno) y espera. */
export async function flushBoardSaves(): Promise<void> {
  await current?.();
}
