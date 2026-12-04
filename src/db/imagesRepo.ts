import { db } from './database';
import type { Id, ImageRecord } from '../types';

/** Guarda una imagen en su tabla. */
export async function saveImage(record: ImageRecord): Promise<void> {
  await db.images.add(record);
}

/** Lee el archivo de una imagen por su identificador. */
export async function getImageBlob(id: Id): Promise<Blob | undefined> {
  return (await db.images.get(id))?.blob;
}

export async function deleteImage(id: Id): Promise<void> {
  await db.images.delete(id);
}
