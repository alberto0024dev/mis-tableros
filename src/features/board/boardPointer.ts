/**
 * Última posición del ratón sobre el tablero (coordenadas de pantalla), para
 * colocar lo que se pega "donde está el cursor". null = el ratón no está encima.
 * Estado temporal de la interfaz: no se guarda.
 */
let last: { x: number; y: number } | null = null;

export function setBoardPointer(point: { x: number; y: number } | null): void {
  last = point;
}

export function getBoardPointer(): { x: number; y: number } | null {
  return last;
}
