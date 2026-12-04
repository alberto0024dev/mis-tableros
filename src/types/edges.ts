import type { Edge } from '@xyflow/react';
import type { Id } from './common';

/** Flecha en memoria: es directamente una conexión de React Flow. */
export type AppEdge = Edge;

/** Flecha guardada en Dexie. */
export type StoredEdge = {
  id: Id;
  profileId: Id;
  /** Nodo de origen. */
  source: Id;
  /** Nodo de destino. */
  target: Id;
  /** Punto de anclaje (handle) en el origen; null = el de por defecto. */
  sourceHandle: string | null;
  /** Punto de anclaje (handle) en el destino. */
  targetHandle: string | null;
};
