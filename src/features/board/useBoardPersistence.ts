import { useCallback, useEffect, useRef } from 'react';
import type {
  Edge,
  OnEdgesChange,
  OnMoveEnd,
  OnNodesChange,
  Viewport,
} from '@xyflow/react';
import { saveBoardChanges, type BoardChanges } from '../../db';
import type { AppNode, Id } from '../../types';
import { isPlaceholderImage, toStoredEdge, toStoredNode } from './boardMapper';
import { registerBoardFlush } from './saveRegistry';

export type SaveStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'error';

/** Cambios discretos (soltar, redimensionar, añadir, borrar): casi inmediato. */
const FAST_DELAY_MS = 100;
/** Cambios continuos (escribir, zoom/desplazamiento): tras dejar de moverse. */
const DEBOUNCE_DELAY_MS = 500;

type Params = {
  profileId: Id;
  nodes: AppNode[];
  edges: Edge[];
  onNodesChange: OnNodesChange<AppNode>;
  onEdgesChange: OnEdgesChange;
  onStatusChange: (status: SaveStatus) => void;
};

type Pending = {
  nodes: Set<Id>;
  removedNodes: Set<Id>;
  edges: Set<Id>;
  removedEdges: Set<Id>;
  view: Viewport | null;
};

const newPending = (): Pending => ({
  nodes: new Set(),
  removedNodes: new Set(),
  edges: new Set(),
  removedEdges: new Set(),
  view: null,
});

const hasPending = (p: Pending) =>
  p.nodes.size > 0 ||
  p.removedNodes.size > 0 ||
  p.edges.size > 0 ||
  p.removedEdges.size > 0 ||
  p.view !== null;

/**
 * Único punto que escucha los cambios del tablero y llama al repositorio.
 * Los componentes de nodo NO hablan con la base de datos: editan sus datos
 * con React Flow (updateNodeData) y este hook se entera por onNodesChange.
 *
 * Solo apunta QUÉ ha cambiado (ids) y al guardar lee el estado actual de
 * esos elementos: nunca se escribe el tablero entero.
 */
export function useBoardPersistence({
  profileId,
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onStatusChange,
}: Params) {
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  const statusCallbackRef = useRef(onStatusChange);
  useEffect(() => {
    nodesRef.current = nodes;
    edgesRef.current = edges;
    statusCallbackRef.current = onStatusChange;
  });

  const pending = useRef<Pending>(newPending());
  const fastTimer = useRef<number | undefined>(undefined);
  const slowTimer = useRef<number | undefined>(undefined);
  const inFlight = useRef(0);
  const failed = useRef(false);
  const queue = useRef<Promise<void>>(Promise.resolve());

  const report = useCallback(() => {
    const status: SaveStatus = failed.current
      ? 'error'
      : inFlight.current > 0
        ? 'saving'
        : hasPending(pending.current)
          ? 'pending'
          : 'saved';
    statusCallbackRef.current(status);
  }, []);

  /** Guarda ya todo lo pendiente. Los guardados se encadenan (en orden). */
  const flush = useCallback((): Promise<void> => {
    window.clearTimeout(fastTimer.current);
    window.clearTimeout(slowTimer.current);
    fastTimer.current = slowTimer.current = undefined;

    const p = pending.current;
    if (!hasPending(p)) return queue.current;
    pending.current = newPending();

    const nodesById = new Map(nodesRef.current.map((n) => [n.id, n]));
    const edgesById = new Map(edgesRef.current.map((e) => [e.id, e]));
    const changes: BoardChanges = {
      nodes: [...p.nodes].flatMap((id) => {
        const n = nodesById.get(id);
        // Una imagen aún procesándose no se guarda; se guardará al tener imagen.
        return n && !isPlaceholderImage(n) ? [toStoredNode(n, profileId)] : [];
      }),
      removedNodeIds: [...p.removedNodes],
      edges: [...p.edges].flatMap((id) => {
        const e = edgesById.get(id);
        return e ? [toStoredEdge(e, profileId)] : [];
      }),
      removedEdgeIds: [...p.removedEdges],
      view: p.view ? { profileId, ...p.view } : undefined,
    };

    inFlight.current++;
    failed.current = false;
    report();

    queue.current = queue.current
      .then(() => saveBoardChanges(changes))
      .then(
        () => {
          inFlight.current--;
          report();
        },
        () => {
          // Fallo: se devuelve a pendiente para reintentar en el próximo guardado.
          inFlight.current--;
          failed.current = true;
          const q = pending.current;
          changes.nodes?.forEach((n) => {
            if (!q.removedNodes.has(n.id)) q.nodes.add(n.id);
          });
          changes.removedNodeIds?.forEach((id) => {
            if (!q.nodes.has(id)) q.removedNodes.add(id);
          });
          changes.edges?.forEach((e) => {
            if (!q.removedEdges.has(e.id)) q.edges.add(e.id);
          });
          changes.removedEdgeIds?.forEach((id) => {
            if (!q.edges.has(id)) q.removedEdges.add(id);
          });
          if (changes.view && !q.view) {
            q.view = { x: changes.view.x, y: changes.view.y, zoom: changes.view.zoom };
          }
          report();
        },
      );
    return queue.current;
  }, [profileId, report]);

  /** Guardado casi inmediato (si ya hay uno programado, no se retrasa). */
  const scheduleFast = useCallback(() => {
    if (fastTimer.current === undefined) {
      fastTimer.current = window.setTimeout(flush, FAST_DELAY_MS);
    }
    report();
  }, [flush, report]);

  /** Guardado con retraso que se reinicia en cada cambio (debounce). */
  const scheduleDebounced = useCallback(() => {
    window.clearTimeout(slowTimer.current);
    slowTimer.current = window.setTimeout(flush, DEBOUNCE_DELAY_MS);
    report();
  }, [flush, report]);

  // Antes de cerrar, recargar, ocultar la pestaña o salir del tablero:
  // ejecutar lo pendiente en ese momento.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', flush);
      document.removeEventListener('visibilitychange', onHide);
      flush(); // al desmontar (volver a perfiles / cambiar de perfil)
    };
  }, [flush]);

  // Permite a otras partes (p. ej. exportar) forzar y esperar los guardados.
  useEffect(() => registerBoardFlush(flush), [flush]);

  /* ---------------------- Escucha de cambios ---------------------- */

  const handleNodesChange = useCallback<OnNodesChange<AppNode>>(
    (changes) => {
      onNodesChange(changes);
      const p = pending.current;
      for (const c of changes) {
        switch (c.type) {
          case 'position':
            // Solo al SOLTAR (dragging pasa a false), no durante el arrastre.
            if (c.dragging === false) {
              p.removedNodes.delete(c.id);
              p.nodes.add(c.id);
              scheduleFast();
            }
            break;
          case 'dimensions':
            // Solo al TERMINAR de redimensionar; la medición inicial no cuenta.
            if (c.resizing === false) {
              p.removedNodes.delete(c.id);
              p.nodes.add(c.id);
              scheduleFast();
            }
            break;
          case 'add':
            p.removedNodes.delete(c.item.id);
            p.nodes.add(c.item.id);
            scheduleFast();
            break;
          case 'update':
          case 'replace': // cambio de datos (texto de nota, URL de enlace…)
          case 'data': // updateNodeData
            // Cambiar solo la selección es estado temporal: no se guarda.
            if (c.type === 'update' && Object.keys(c.item).every((k) => k === 'selected')) {
              break;
            }
            p.removedNodes.delete(c.id);
            p.nodes.add(c.id);
            scheduleDebounced();
            break;
          case 'remove':
            p.nodes.delete(c.id);
            p.removedNodes.add(c.id);
            scheduleFast();
            break;
          default: // select, etc.: estado temporal de la interfaz, no se guarda
            break;
        }
      }
    },
    [onNodesChange, scheduleFast, scheduleDebounced],
  );

  const handleEdgesChange = useCallback<OnEdgesChange>(
    (changes) => {
      onEdgesChange(changes);
      const p = pending.current;
      for (const c of changes) {
        switch (c.type) {
          case 'add':
            p.removedEdges.delete(c.item.id);
            p.edges.add(c.item.id);
            scheduleFast();
            break;
          case 'replace':
          case 'update':
          case 'data':
            p.removedEdges.delete(c.id);
            p.edges.add(c.id);
            scheduleFast();
            break;
          case 'remove':
            p.edges.delete(c.id);
            p.removedEdges.add(c.id);
            scheduleFast();
            break;
          default:
            break;
        }
      }
    },
    [onEdgesChange, scheduleFast],
  );

  /** Zoom y desplazamiento: se guarda al terminar el movimiento. */
  const handleMoveEnd = useCallback<OnMoveEnd>(
    (_event, viewport) => {
      pending.current.view = viewport;
      scheduleDebounced();
    },
    [scheduleDebounced],
  );

  return {
    onNodesChange: handleNodesChange,
    onEdgesChange: handleEdgesChange,
    onMoveEnd: handleMoveEnd,
    flush,
  };
}
