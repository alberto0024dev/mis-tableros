import imageCompression from 'browser-image-compression';
import { saveImage } from '../db';
import type { Id } from '../types';

/** Peso máximo del archivo original. */
export const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
/** Si el lado mayor supera esto, se reduce manteniendo la proporción. */
export const MAX_IMAGE_SIDE = 2000;
/**
 * Si el archivo pesa más que esto se recomprime a WebP, aunque no pase de
 * MAX_IMAGE_SIDE (así un PNG pesado de 1500 px también adelgaza). Solo se
 * conserva el resultado si pesa menos que el original.
 */
export const RECOMPRESS_ABOVE_BYTES = 1.5 * 1024 * 1024;

/** Formatos raster que Chrome sabe mostrar. (SVG, HEIC, etc. se rechazan.) */
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/bmp',
  'image/avif',
];

/** Error con un mensaje claro para mostrar tal cual al usuario. */
export class ImageImportError extends Error {}

export type ImportedImage = {
  /** Id del registro guardado en la tabla de imágenes. */
  imageId: Id;
  /** Ancho / alto de la imagen final. */
  aspectRatio: number;
  /** Dimensiones finales (tras reducir). */
  width: number;
  height: number;
};

const megabytes = (bytes: number) => Math.round((bytes / 1024 / 1024) * 10) / 10;

/** Paso 1. Devuelve un aviso claro si el archivo no sirve, o null si es válido. */
export function validateImageFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return file.type.startsWith('image/')
      ? `«${file.name}» tiene un formato de imagen no compatible (${file.type}).`
      : `«${file.name}» no es una imagen.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `«${file.name}» pesa ${megabytes(file.size)} MB; el máximo es ${megabytes(MAX_IMAGE_BYTES)} MB.`;
  }
  return null;
}

async function readSize(blob: Blob): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(blob);
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return size;
}

/**
 * Flujo común de TODA imagen (subida, pegada o soltada):
 *  1. valida que es una imagen y que no pesa demasiado;
 *  2. la reduce si el lado mayor supera ~2.000 px (WebP, conserva transparencia);
 *  3. lee sus dimensiones finales y calcula la proporción;
 *  4. la guarda en la tabla de imágenes y devuelve su identificador.
 * (Crear el elemento en el tablero es cosa del tablero: useBoardImages.)
 *
 * Lanza ImageImportError con un mensaje listo para mostrar.
 */
export async function importImage(file: File, profileId: Id): Promise<ImportedImage> {
  // 1. Comprobar
  const problem = validateImageFile(file);
  if (problem) throw new ImageImportError(problem);

  // 2. Reducir (solo si hace falta)
  let original: { width: number; height: number };
  try {
    original = await readSize(file);
  } catch {
    throw new ImageImportError(`No se pudo leer «${file.name}». ¿Está dañada?`);
  }

  let blob: Blob = file.slice(0, file.size, file.type); // Blob sin nombre de archivo
  // Se reduce si el lado mayor pasa de MAX_IMAGE_SIDE (memoria al mostrarla) o si
  // pesa más de RECOMPRESS_ABOVE_BYTES (espacio y copias de seguridad). Cualquiera
  // de las dos basta. Los GIF no se tocan nunca: se perdería la animación.
  const tooBig = Math.max(original.width, original.height) > MAX_IMAGE_SIDE;
  const tooHeavy = file.size > RECOMPRESS_ABOVE_BYTES;
  const needsResize = file.type !== 'image/gif' && (tooBig || tooHeavy);
  let resized = false;
  if (needsResize) {
    try {
      const result = await imageCompression(file, {
        maxWidthOrHeight: MAX_IMAGE_SIDE, // nunca agranda una imagen más pequeña
        fileType: 'image/webp', // WebP conserva la transparencia de los PNG
        initialQuality: 0.85,
        maxSizeMB: 8,
        // El worker se descarga de un CDN: se desactiva para funcionar sin red.
        useWebWorker: false,
      });
      // Pasa de MAX_IMAGE_SIDE: el resultado vale siempre (hay que bajar píxeles).
      // Solo pesa de más: vale únicamente si de verdad adelgazó; si no, se queda
      // el original (un JPG ya optimizado puede salir más grande en WebP).
      if (tooBig || result.size < file.size) {
        blob = result;
        resized = true;
      }
    } catch {
      throw new ImageImportError(`No se pudo reducir «${file.name}».`);
    }
  }

  // 3. Dimensiones finales y proporción
  const final = resized ? await readSize(blob) : original;
  const aspectRatio = final.width / final.height;

  // 4. Guardar en la tabla de imágenes
  const imageId = crypto.randomUUID();
  try {
    await saveImage({
      id: imageId,
      profileId,
      blob,
      mimeType: blob.type || file.type,
      originalWidth: original.width,
      originalHeight: original.height,
    });
  } catch (error) {
    const quota = error instanceof DOMException && error.name === 'QuotaExceededError';
    throw new ImageImportError(
      quota
        ? 'No hay espacio suficiente en el navegador para guardar la imagen.'
        : `No se pudo guardar «${file.name}».`,
    );
  }

  return { imageId, aspectRatio, ...final };
}
