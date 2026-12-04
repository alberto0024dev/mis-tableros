import type { Viewport } from '@xyflow/react';
import type { Id } from './common';

/** Vista guardada del tablero: un registro por perfil. */
export type BoardView = {
  /** Clave primaria: un perfil, una vista. */
  profileId: Id;
} & Viewport; // { x, y, zoom }
