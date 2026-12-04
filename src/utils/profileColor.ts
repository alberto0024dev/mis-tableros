/** Cantidad de colores de tarjeta definidos en ProfileCard.module.css (tone0…tone15). */
export const PROFILE_TONES = 16;

/**
 * Color de la tarjeta de un perfil: sale de su identificador, así que cada
 * perfil tiene "el suyo" (parecen aleatorios entre sí) pero nunca cambia al
 * recargar. No hace falta guardar nada.
 */
export function profileTone(id: string): number {
  let hash = 2166136261; // FNV-1a
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % PROFILE_TONES;
}
