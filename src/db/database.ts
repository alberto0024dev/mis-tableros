import Dexie, { type EntityTable } from 'dexie';
import type {
  Profile,
  StoredNode,
  StoredEdge,
  ImageRecord,
  BoardView,
} from '../types';

export const DB_NAME = 'tablero-visual';

export class TableroDB extends Dexie {
  profiles!: EntityTable<Profile, 'id'>;
  nodes!: EntityTable<StoredNode, 'id'>;
  edges!: EntityTable<StoredEdge, 'id'>;
  images!: EntityTable<ImageRecord, 'id'>;
  views!: EntityTable<BoardView, 'profileId'>;

  constructor() {
    super(DB_NAME);

    // Versión 1 del esquema. Si añades una tabla o un índice, NO edites esta
    // versión: añade this.version(2).stores({...}) (solo lo que cambia) y,
    // si hay que transformar datos existentes, un .upgrade(tx => ...).
    // Solo se listan las claves y los índices; el resto de campos se guardan igual.
    this.version(1).stores({
      profiles: 'id, name, lastUsedAt',
      nodes: 'id, profileId',
      edges: 'id, profileId',
      images: 'id, profileId',
      views: 'profileId', // clave primaria = profileId (una vista por perfil)
    });
  }
}

export const db = new TableroDB();
