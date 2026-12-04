import type { Edge } from '@xyflow/react';
import type { AppNode, Id, StoredEdge, StoredNode } from '../../types';
import { EDGE_DEFAULTS } from './edgeOptions';

/**
 * Conversión entre lo que guarda la base de datos y lo que usa React Flow.
 * Es el único sitio que conoce ambos formatos.
 */

export function toFlowNode(s: StoredNode): AppNode {
  const node = {
    id: s.id,
    type: s.type,
    position: s.position,
    data: s.data,
    // Tamaño 0 = "automático" (todavía sin medir): no se fuerza.
    ...(s.size.width > 0 && s.size.height > 0
      ? { width: s.size.width, height: s.size.height }
      : {}),
  };
  return node as AppNode;
}

export function toStoredNode(node: AppNode, profileId: Id): StoredNode {
  return {
    id: node.id,
    profileId,
    type: node.type,
    position: { x: node.position.x, y: node.position.y },
    size: {
      width: node.width ?? node.measured?.width ?? 0,
      height: node.height ?? node.measured?.height ?? 0,
    },
    data: node.data,
  } as StoredNode;
}

export function toFlowEdge(s: StoredEdge): Edge {
  return {
    id: s.id,
    source: s.source,
    target: s.target,
    sourceHandle: s.sourceHandle,
    targetHandle: s.targetHandle,
    ...EDGE_DEFAULTS,
  };
}

export function toStoredEdge(edge: Edge, profileId: Id): StoredEdge {
  return {
    id: edge.id,
    profileId,
    source: edge.source,
    target: edge.target,
    sourceHandle: edge.sourceHandle ?? null,
    targetHandle: edge.targetHandle ?? null,
  };
}

/**
 * Elemento imagen que todavía se está procesando (sin imagen guardada):
 * existe solo en pantalla y no se escribe en la base de datos.
 */
export function isPlaceholderImage(node: AppNode): boolean {
  return node.type === 'image' && !node.data.imageId;
}
