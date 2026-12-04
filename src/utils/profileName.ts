import type { Id, Profile } from '../types';

export const MAX_PROFILE_NAME_LENGTH = 40;

/**
 * Devuelve un mensaje de error o null si el nombre es válido.
 * `ignoreId`: perfil que se está renombrando (no cuenta como duplicado).
 */
export function validateProfileName(
  name: string,
  profiles: Profile[],
  ignoreId?: Id,
): string | null {
  const clean = name.trim();
  if (!clean) return 'El nombre no puede estar vacío.';
  if (clean.length > MAX_PROFILE_NAME_LENGTH) {
    return `Máximo ${MAX_PROFILE_NAME_LENGTH} caracteres.`;
  }
  const exists = profiles.some(
    (p) =>
      p.id !== ignoreId &&
      p.name.trim().toLocaleLowerCase('es') === clean.toLocaleLowerCase('es'),
  );
  if (exists) return 'Ya existe un tablero con ese nombre.';
  return null;
}

/** "Tablero 1", "Tablero 2"... el primero que no esté en uso. */
export function suggestProfileName(profiles: Profile[]): string {
  let n = 1;
  while (validateProfileName(`Tablero ${n}`, profiles) !== null) n++;
  return `Tablero ${n}`;
}
