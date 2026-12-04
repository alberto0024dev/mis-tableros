/**
 * Pide al navegador almacenamiento persistente para que no lo libere
 * si falta espacio. Devuelve si está concedido. Nunca lanza error.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

