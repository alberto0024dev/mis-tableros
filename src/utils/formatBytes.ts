const oneDecimal = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
const twoDecimals = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });

/** Peso legible en español: "340 KB", "12,4 MB", "1,25 GB". */
export function formatBytes(bytes: number): string {
  const KB = 1024;
  const MB = KB * 1024;
  const GB = MB * 1024;
  if (bytes < KB) return 'menos de 1 KB';
  // Redondeado a KB entero; si el redondeo llega a 1024 KB ya es 1 MB.
  if (Math.round(bytes / KB) < 1024) return `${Math.round(bytes / KB)} KB`;
  if (Math.round((bytes / MB) * 10) / 10 < 1024) return `${oneDecimal.format(bytes / MB)} MB`;
  return `${twoDecimals.format(bytes / GB)} GB`;
}
