import type { Id, Timestamp } from './common';

export type Profile = {
  id: Id;
  name: string;
  createdAt: Timestamp;
  lastUsedAt: Timestamp;
  /** Última vez que se exportó una copia de seguridad (ZIP). Ausente = nunca. */
  lastExportedAt?: Timestamp;
  /** Imagen de portada de la tarjeta (ya reducida). Ausente = color automático. */
  cover?: Blob;
};
