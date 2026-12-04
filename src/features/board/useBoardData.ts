import { useCallback, useEffect, useState } from 'react';
import type { Edge, Viewport } from '@xyflow/react';
import { loadBoard } from '../../db';
import type { AppNode, Id } from '../../types';
import { toFlowEdge, toFlowNode } from './boardMapper';

export type BoardData = {
  nodes: AppNode[];
  edges: Edge[];
  /** Vista guardada; undefined si el perfil nunca se ha abierto. */
  viewport: Viewport | undefined;
};

type Result =
  | { profileId: Id; attempt: number; status: 'ready'; data: BoardData }
  | { profileId: Id; attempt: number; status: 'error' };

/**
 * Carga el tablero del perfil (solo sus datos). Si cambia el perfil, el
 * resultado anterior deja de valer al instante: nunca se mezclan tableros.
 */
export function useBoardData(profileId: Id) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadBoard(profileId)
      .then((stored) => {
        if (cancelled) return;
        setResult({
          profileId,
          attempt,
          status: 'ready',
          data: {
            nodes: stored.nodes.map(toFlowNode),
            edges: stored.edges.map(toFlowEdge),
            viewport: stored.view && {
              x: stored.view.x,
              y: stored.view.y,
              zoom: stored.view.zoom,
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled) setResult({ profileId, attempt, status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [profileId, attempt]);

  // El resultado solo cuenta si es de ESTE perfil y de este intento.
  const current =
    result && result.profileId === profileId && result.attempt === attempt
      ? result
      : null;

  const retry = useCallback(() => setAttempt((a) => a + 1), []);

  return {
    status: current?.status ?? ('loading' as const),
    data: current?.status === 'ready' ? current.data : null,
    retry,
  };
}
