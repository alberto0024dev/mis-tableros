import { useCallback } from 'react';
import { useReactFlow, useReactFlowStoreApi } from '@xyflow/react';
import type { AppNode, NodeDataMap, NodeType } from '../../types';
import { requestFocus } from '../nodes/focusRequest';
import { videoHeightFor } from '../nodes/videoSize';

/** Tipos que se crean con addNode (la imagen tiene su propio flujo: useBoardImages). */
export type CreatableType = Extract<NodeType, 'note' | 'link' | 'video' | 'todo'>;

/** Datos iniciales opcionales (p. ej. el texto de una nota pegada). */
export type InitialData = Partial<NodeDataMap[CreatableType]>;

const DEFAULTS: Record<
  CreatableType,
  { width: number; height: number; data: AppNode['data'] }
> = {
  note: { width: 240, height: 160, data: { text: '' } },
  link: { width: 280, height: 170, data: { url: '', title: '' } },
  todo: { width: 270, height: 240, data: { title: '', items: [] } },
  // El vídeo siempre nace con su enlace (initialData); 16:9 + barra superior.
  video: { width: 480, height: videoHeightFor(480), data: { videoId: '', url: '' } },
};

/** Desplazamiento entre elementos creados seguidos, para que no se tapen. */
const STACK_OFFSET = 24;

/**
 * Crea un elemento en el centro de lo que se ve ahora, lo deja seleccionado
 * y, si nace vacío, pide el foco para poder escribir enseguida.
 * Con `initialData` (contenido pegado) nace ya relleno y sin robar el foco.
 * Con `at` nace en ese punto del tablero en vez de en el centro.
 */
export function useAddNode() {
  const { addNodes, getNodes, updateNode } = useReactFlow<AppNode>();
  const store = useReactFlowStoreApi();

  return useCallback(
    (type: CreatableType, initialData?: InitialData, at?: { x: number; y: number }) => {
      const { width, height, transform } = store.viewportStore.getState();
      const [tx, ty, zoom] = transform;
      const def = DEFAULTS[type];

      // Esquina del elemento: el punto indicado (p. ej. un clic derecho, ya en
      // coordenadas del tablero) o, si no hay, el centro de la zona visible.
      let x = at ? at.x : (width / 2 - tx) / zoom - def.width / 2;
      let y = at ? at.y : (height / 2 - ty) / zoom - def.height / 2;

      const existing = getNodes();
      while (
        existing.some(
          (n) => Math.abs(n.position.x - x) < 1 && Math.abs(n.position.y - y) < 1,
        )
      ) {
        x += STACK_OFFSET;
        y += STACK_OFFSET;
      }

      // Solo el nuevo queda seleccionado.
      existing
        .filter((n) => n.selected)
        .forEach((n) => updateNode(n.id, { selected: false }));

      const id = crypto.randomUUID();
      if (!initialData) requestFocus(id);
      addNodes({
        id,
        type,
        position: { x, y },
        width: def.width,
        height: def.height,
        selected: true,
        data: { ...def.data, ...initialData },
      } as AppNode);
    },
    [addNodes, getNodes, updateNode, store],
  );
}
