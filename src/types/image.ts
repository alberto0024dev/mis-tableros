import type { Id } from './common';

/** Imagen guardada en su propia tabla, separada del nodo. */
export type ImageRecord = {
  id: Id;
  profileId: Id;
  /** Archivo ya reducido (~2.000 px). */
  blob: Blob;
  /** Tipo de archivo, p. ej. 'image/webp' o 'image/jpeg'. */
  mimeType: string;
  /** Dimensiones del original, antes de reducir. */
  originalWidth: number;
  originalHeight: number;
};
