import { ImageImportError, validateImageFile } from './importImage';

/** Lado mayor de la portada: sobra para una tarjeta (también en pantallas de alta densidad). */
export const COVER_MAX_SIDE = 800;

/**
 * Prepara la imagen de portada de un perfil: la valida y la reduce a WebP de
 * como mucho 800 px (suele quedar en ~30–80 KB). Un GIF animado se queda en su
 * primer fotograma. Lanza ImageImportError con un mensaje listo para mostrar.
 */
export async function importCover(file: File): Promise<Blob> {
  const problem = validateImageFile(file);
  if (problem) throw new ImageImportError(problem);

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file); // respeta la orientación EXIF
  } catch {
    throw new ImageImportError(`No se pudo leer «${file.name}». ¿Está dañada?`);
  }

  try {
    const scale = Math.min(1, COVER_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('sin canvas');
    context.drawImage(bitmap, 0, 0, width, height);
    return await canvas.convertToBlob({ type: 'image/webp', quality: 0.82 });
  } catch {
    throw new ImageImportError(`No se pudo preparar «${file.name}» como portada.`);
  } finally {
    bitmap.close();
  }
}
