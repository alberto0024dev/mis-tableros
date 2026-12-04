const format = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' });

/** "19 nov 2026, 12:30" */
export function formatDateTime(timestamp: number): string {
  return format.format(timestamp);
}
