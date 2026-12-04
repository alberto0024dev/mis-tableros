export type Theme = 'light' | 'dark';

const KEY = 'tablero:theme';
const listeners = new Set<() => void>();

function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Tema guardado por el usuario; si no hay, el del sistema. */
export function getTheme(): Theme {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    /* sin localStorage: se usa el del sistema */
  }
  return systemTheme();
}

/** Aplica el tema al documento (el atributo lo leen las variables de global.css). */
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
}

export function setTheme(theme: Theme): void {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* nada: el cambio vale solo para esta sesión */
  }
  applyTheme(theme);
  listeners.forEach((listener) => listener());
}

/** Para useSyncExternalStore. */
export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Lo que el script de index.html ya dejó puesto (evita el parpadeo al cargar). */
export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}
