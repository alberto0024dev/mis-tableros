import { normalizeUrl } from './url';
import { parseYouTubeId } from './youtube';

export type PastedContent =
  | { kind: 'youtube'; videoId: string; url: string }
  | { kind: 'link'; url: string }
  | { kind: 'note'; text: string };

/**
 * Decide qué elemento crear a partir de texto pegado:
 * enlace de YouTube -> vídeo, otra URL -> enlace, cualquier otro texto -> nota.
 *
 * Para considerarlo URL se exige protocolo explícito (http/https) o "www.":
 * así una palabra suelta como "hola.mundo" sigue siendo texto normal.
 */
export function classifyPastedText(raw: string): PastedContent | null {
  const text = raw.trim();
  if (!text) return null;

  if (!/\s/.test(text) && /^(https?:\/\/|www\.)/i.test(text)) {
    const url = normalizeUrl(text);
    if (url) {
      const videoId = parseYouTubeId(url);
      return videoId ? { kind: 'youtube', videoId, url } : { kind: 'link', url };
    }
  }

  return { kind: 'note', text: raw.replace(/\r\n?/g, '\n').trim() };
}
