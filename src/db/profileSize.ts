import { db } from './database';
import type { Id } from '../types';

/**
 * Cuánto ocupa un tablero en el navegador, en bytes: sus imágenes (ya
 * reducidas), la portada y los datos de elementos y flechas. Es una estimación
 * muy cercana; no cuenta el espacio interno extra que reserva la base de datos.
 * Se puede usar dentro de useLiveQuery: se recalcula cuando cambia algo del tablero.
 */
export async function getProfileSize(profileId: Id): Promise<number> {
  const [profile, images, nodes, edges] = await Promise.all([
    db.profiles.get(profileId),
    db.images.where('profileId').equals(profileId).toArray(),
    db.nodes.where('profileId').equals(profileId).toArray(),
    db.edges.where('profileId').equals(profileId).toArray(),
  ]);

  const imageBytes = images.reduce((sum, image) => sum + image.blob.size, 0);
  const coverBytes = profile?.cover?.size ?? 0;
  const dataBytes = new Blob([JSON.stringify(nodes), JSON.stringify(edges)]).size;
  return imageBytes + coverBytes + dataBytes;
}
