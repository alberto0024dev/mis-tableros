import { DATA_VERSION } from '../../types';

/**
 * FORMATO DE LA COPIA DE SEGURIDAD (ZIP)
 *
 * Un perfil:
 *   manifest.json            qué es, versión del formato, fecha y datos del perfil
 *   board.json               elementos, flechas, vista e información de las imágenes
 *   images/<id>.<ext>        un archivo por imagen (ya reducida)
 *   cover.<ext>              (opcional) imagen de portada del perfil
 *
 * Todos los perfiles ("Exportar todo"): una carpeta por perfil, con board.json e
 * images/ dentro, y en la raíz un manifest.json que las lista:
 *   manifest.json
 *   Viajes/board.json
 *   Viajes/images/<id>.webp
 *   Trabajo/board.json
 *   ...
 *
 * Los identificadores del ZIP son solo para enlazar elementos entre sí: al
 * importar se generan otros nuevos.
 */
export const APP_ID = 'tablero-visual';
export const FORMAT_VERSION = DATA_VERSION;

export const MANIFEST_FILE = 'manifest.json';
export const BOARD_FILE = 'board.json';
export const IMAGES_DIR = 'images/';
export const COVER_BASENAME = 'cover';

/** Peso máximo del ZIP al importar (se lee entero en memoria). */
export const MAX_ZIP_BYTES = 500 * 1024 * 1024;
/** Límites de seguridad al importar, contra archivos manipulados. */
export const MAX_NODES = 20_000;
export const MAX_EDGES = 50_000;
export const MAX_IMAGES = 5_000;
export const MAX_PROFILES = 200;

export const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
  'image/avif': 'avif',
};
