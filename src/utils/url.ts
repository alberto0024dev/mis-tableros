/**
 * Normaliza lo que escribe el usuario a una URL http(s) válida.
 * - Sin protocolo: añade https://
 * - Otros protocolos (javascript:, mailto:, file:…): se rechazan.
 * Devuelve null si no es una dirección válida.
 */
export function normalizeUrl(input: string): string | null {
  const text = input.trim();
  if (!text || /\s/.test(text)) return null;

  let candidate = text;
  if (!/^https?:\/\//i.test(text)) {
    // "algo:" que no sea host:puerto (localhost:3000) es otro protocolo.
    if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(text)) return null;
    candidate = `https://${text}`;
  }

  try {
    const url = new URL(candidate);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const host = url.hostname;
    // Debe parecer un dominio (con punto), localhost o una IP.
    if (!host.includes('.') && host !== 'localhost') return null;
    return url.href;
  } catch {
    return null;
  }
}

/** Dominio sin "www.": "https://www.ejemplo.com/a" -> "ejemplo.com". */
export function getDomain(href: string): string {
  try {
    return new URL(href).hostname.replace(/^www\./, '');
  } catch {
    return href;
  }
}

/** Dirección resumida para mostrar: sin protocolo, sin "www." ni barra final. */
export function shortUrl(href: string): string {
  try {
    const url = new URL(href);
    const rest = `${url.pathname}${url.search}`.replace(/\/$/, '');
    return `${getDomain(href)}${rest}`;
  } catch {
    return href;
  }
}
