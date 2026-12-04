import { useReactFlow } from '@xyflow/react';
import { ContextMenu } from '../../components/ContextMenu/ContextMenu';
import type { Id } from '../../types';

export type NodeMenuTarget = {
  /** Dónde se hizo clic derecho (pantalla). */
  x: number;
  y: number;
  /** Elementos sobre los que actúa el menú (el pulsado, o toda la selección si él formaba parte). */
  ids: Id[];
};

type Props = {
  target: NodeMenuTarget;
  onDuplicate: (ids: Id[]) => void;
  onClose: () => void;
};

/** Menú de clic derecho sobre un elemento del tablero: Duplicar y Eliminar. */
export function NodeContextMenu({ target, onDuplicate, onClose }: Props) {
  const { deleteElements } = useReactFlow();
  const many = target.ids.length > 1;
  const noun = many ? `${target.ids.length} elementos` : '';

  return (
    <ContextMenu
      x={target.x}
      y={target.y}
      label={many ? `Acciones para ${noun}` : 'Acciones del elemento'}
      onClose={onClose}
      items={[
        {
          label: many ? `Duplicar ${noun}` : 'Duplicar',
          onSelect: () => onDuplicate(target.ids),
        },
        {
          label: many ? `Eliminar ${noun}` : 'Eliminar',
          danger: true,
          // Borra también sus flechas y sus imágenes (lo gestiona el guardado).
          onSelect: () => void deleteElements({ nodes: target.ids.map((id) => ({ id })) }),
        },
      ]}
    />
  );
}
