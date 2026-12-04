/** Fecha local como AAAA-MM-DD, para nombres de archivo. */
export function dateStamp(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Nombre apto para archivos y carpetas (quita caracteres no permitidos). */
export function safeFileName(name: string): string {
  const clean = Array.from(name.normalize('NFC'))
    .filter((ch) => ch.charCodeAt(0) >= 32) // sin caracteres de control
    .join('')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '')
    .slice(0, 60);
  return clean || 'tablero';
}

/** Descarga un archivo generado en el navegador. */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Margen para que el navegador empiece la descarga antes de liberar la URL.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
