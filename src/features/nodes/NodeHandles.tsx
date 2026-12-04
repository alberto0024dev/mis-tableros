import { Handle, Position } from '@xyflow/react';

const SIDES = [
  { id: 'top', position: Position.Top },
  { id: 'right', position: Position.Right },
  { id: 'bottom', position: Position.Bottom },
  { id: 'left', position: Position.Left },
] as const;

/**
 * Puntos de anclaje en los cuatro lados. Todos son "source": con
 * connectionMode="loose" cualquier punto se puede conectar con cualquier otro.
 * Solo se ven al pasar el ratón o al seleccionar el elemento (ver global.css).
 * Colócalo FUERA de cualquier capa con overflow:hidden, o se recortarán.
 */
export function NodeHandles() {
  return (
    <>
      {SIDES.map((side) => (
        <Handle key={side.id} id={side.id} type="source" position={side.position} />
      ))}
    </>
  );
}
