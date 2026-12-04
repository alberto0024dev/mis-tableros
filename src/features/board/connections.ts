import type { Connection, Edge } from '@xyflow/react';

export type Side = 'top' | 'right' | 'bottom' | 'left';

/** Un mismo extremo: elemento + punto de anclaje. */
const end = (nodeId: string, handle: string | null | undefined) => `${nodeId}:${handle ?? ''}`;

/**
 * ¿Ya hay una flecha entre estos dos mismos puntos? Cuenta en cualquiera de
 * los dos sentidos (A→B es lo mismo que B→A para este tablero).
 */
export function isDuplicateConnection(c: Connection | Edge, edges: Edge[]): boolean {
  const a = end(c.source, c.sourceHandle);
  const b = end(c.target, c.targetHandle);
  return edges.some((e) => {
    const ea = end(e.source, e.sourceHandle);
    const eb = end(e.target, e.targetHandle);
    return (ea === a && eb === b) || (ea === b && eb === a);
  });
}

/** Lado del rectángulo más cercano a un punto (para soltar sobre el cuerpo de un elemento). */
export function nearestSide(
  point: { x: number; y: number },
  rect: { x: number; y: number; width: number; height: number },
): Side {
  const distances: Record<Side, number> = {
    left: point.x - rect.x,
    right: rect.x + rect.width - point.x,
    top: point.y - rect.y,
    bottom: rect.y + rect.height - point.y,
  };
  return (Object.keys(distances) as Side[]).reduce((best, side) =>
    distances[side] < distances[best] ? side : best,
  );
}
