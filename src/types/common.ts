/** Identificador único (se genera con crypto.randomUUID()). */
export type Id = string;

/** Marca de tiempo en milisegundos (Date.now()). */
export type Timestamp = number;

/**
 * Versión del formato de datos (IndexedDB y ZIP de exportación).
 * Súbela cuando cambie la estructura y añade una migración.
 */
export const DATA_VERSION = 1;
