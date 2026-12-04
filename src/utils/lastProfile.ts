const KEY = 'tablero:lastProfileId';

export function getLastProfileId(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setLastProfileId(id: string): void {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* sin localStorage: simplemente no se recuerda */
  }
}

export function clearLastProfileId(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nada */
  }
}
