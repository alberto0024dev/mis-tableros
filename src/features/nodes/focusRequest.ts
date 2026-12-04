/**
 * Petición de foco para elementos recién creados ("listo para escribir").
 * Es estado temporal de la interfaz: no se guarda. La barra de herramientas
 * pide el foco y el componente del nodo lo consume al montarse.
 */
const requested = new Set<string>();

export function requestFocus(nodeId: string): void {
  requested.add(nodeId);
}

/** true una sola vez si se pidió foco para este nodo. */
export function consumeFocusRequest(nodeId: string): boolean {
  return requested.delete(nodeId);
}
