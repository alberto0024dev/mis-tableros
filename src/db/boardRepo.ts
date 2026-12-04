import { db } from './database';
import type { BoardView, Id, StoredEdge, StoredNode } from '../types';

export type StoredBoard = {
  nodes: StoredNode[];
  edges: StoredEdge[];
  view: BoardView | undefined;
};

/** Carga SOLO lo del perfil indicado: elementos, flechas y vista. */
export function loadBoard(profileId: Id): Promise<StoredBoard> {
  return db.transaction('r', [db.nodes, db.edges, db.views], async () => {
    const [nodes, edges, view] = await Promise.all([
      db.nodes.where('profileId').equals(profileId).toArray(),
      db.edges.where('profileId').equals(profileId).toArray(),
      db.views.get(profileId),
    ]);
    return { nodes, edges, view };
  });
}

/** Cambios incrementales: solo lo que ha cambiado, no el tablero entero. */
export type BoardChanges = {
  /** Elementos nuevos o modificados (se insertan o reemplazan). */
  nodes?: StoredNode[];
  removedNodeIds?: Id[];
  edges?: StoredEdge[];
  removedEdgeIds?: Id[];
  view?: BoardView;
};

/**
 * Aplica los cambios en una sola transacción. Al borrar un elemento de tipo
 * imagen, borra también su imagen de la tabla `images`.
 */
export function saveBoardChanges(changes: BoardChanges): Promise<void> {
  const { nodes = [], removedNodeIds = [], edges = [], removedEdgeIds = [], view } =
    changes;

  return db.transaction(
    'rw',
    [db.nodes, db.edges, db.images, db.views],
    async () => {
      if (removedNodeIds.length > 0) {
        const removed = await db.nodes.bulkGet(removedNodeIds);
        const imageIds = removed.flatMap((n) =>
          n?.type === 'image' ? [n.data.imageId] : [],
        );
        // Sus flechas también (React Flow ya avisa de ellas; esto es una red de seguridad).
        const gone = new Set(removedNodeIds);
        const profileIds = new Set(removed.flatMap((n) => (n ? [n.profileId] : [])));
        for (const profileId of profileIds) {
          const orphaned = (await db.edges.where('profileId').equals(profileId).toArray())
            .filter((e) => gone.has(e.source) || gone.has(e.target))
            .map((e) => e.id);
          if (orphaned.length > 0) await db.edges.bulkDelete(orphaned);
        }
        await db.nodes.bulkDelete(removedNodeIds);
        if (imageIds.length > 0) await db.images.bulkDelete(imageIds);
      }
      if (removedEdgeIds.length > 0) await db.edges.bulkDelete(removedEdgeIds);
      if (nodes.length > 0) await db.nodes.bulkPut(nodes);
      if (edges.length > 0) await db.edges.bulkPut(edges);
      if (view) await db.views.put(view);
    },
  );
}
