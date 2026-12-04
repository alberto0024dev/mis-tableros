import { normalizeUrl } from './url';

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/**
 * Extrae el id de un enlace de YouTube (watch, youtu.be, shorts, embed, live).
 * Devuelve null si no es un enlace de YouTube con un id válido.
 */
export function parseYouTubeId(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

  const host = url.hostname.replace(/^(www|m|music)\./, '');
  let id: string | null = null;

  if (host === 'youtu.be') {
    id = url.pathname.slice(1).split('/')[0] || null;
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (url.pathname === '/watch') {
      id = url.searchParams.get('v');
    } else {
      id = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?]+)/)?.[1] ?? null;
    }
  }

  return id && VIDEO_ID.test(id) ? id : null;
}

/** Enlace para abrir el vídeo en YouTube. */
export function youtubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

/**
 * Miniatura (dirección predecible a partir del id). hqdefault existe para
 * todos los vídeos; es 4:3 con barras negras arriba y abajo, que se recortan
 * al mostrarla en 16:9 (object-fit: cover).
 */
export function youtubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

/** Reproductor incrustado, en el dominio sin cookies de seguimiento. */
export function youtubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1`;
}

/**
 * Lo que escribe el usuario -> id y URL normalizada, o null si no es de YouTube.
 * Acepta enlaces sin "https://".
 */
export function resolveYouTubeLink(input: string): { videoId: string; url: string } | null {
  const url = normalizeUrl(input);
  const videoId = url ? parseYouTubeId(url) : null;
  return url && videoId ? { videoId, url } : null;
}
