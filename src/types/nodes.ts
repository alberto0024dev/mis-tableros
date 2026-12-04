import type { Node } from '@xyflow/react';
import type { Id } from './common';

/* ------------------------------------------------------------------ */
/* Datos propios de cada tipo de elemento                              */
/* (type y no interface: React Flow exige Record<string, unknown>)     */
/* ------------------------------------------------------------------ */

export type NoteData = {
  text: string;
};

export type LinkData = {
  url: string;
  title?: string;
};

export type ImageNodeData = {
  /** Id del registro en la tabla de imágenes. Vacío = aún procesándose (no se guarda). */
  imageId: Id;
  /** Proporción ancho / alto, para mantener el tamaño al redimensionar. */
  aspectRatio: number;
};

export type VideoData = {
  /** Id del vídeo de YouTube (11 caracteres). */
  videoId: string;
  /** URL original pegada por el usuario. */
  url: string;
};

export type TodoItem = {
  /** Identificador de la tarea dentro de su lista (solo para React y para enlazar). */
  id: string;
  text: string;
  done: boolean;
};

export type TodoData = {
  title: string;
  items: TodoItem[];
};

/** Relación tipo de elemento -> sus datos. Añadir un tipo nuevo empieza aquí. */
export type NodeDataMap = {
  note: NoteData;
  link: LinkData;
  image: ImageNodeData;
  video: VideoData;
  todo: TodoData;
};

export type NodeType = keyof NodeDataMap;

export const NODE_TYPES: readonly NodeType[] = ['note', 'link', 'image', 'video', 'todo'];

/* ------------------------------------------------------------------ */
/* Nodos de React Flow (en memoria, lo que pinta el tablero)           */
/* ------------------------------------------------------------------ */

export type NoteNode = Node<NoteData, 'note'>;
export type LinkNode = Node<LinkData, 'link'>;
export type ImageNode = Node<ImageNodeData, 'image'>;
export type VideoNode = Node<VideoData, 'video'>;
export type TodoNode = Node<TodoData, 'todo'>;

/** Unión de todos los nodos: permite discriminar por `type`. */
export type AppNode = NoteNode | LinkNode | ImageNode | VideoNode | TodoNode;

/* ------------------------------------------------------------------ */
/* Registro guardado en Dexie                                          */
/* Solo lo necesario: sin selected, dragging, etc. (estado temporal).  */
/* ------------------------------------------------------------------ */

type StoredNodeBase<T extends NodeType> = {
  id: Id;
  profileId: Id;
  type: T;
  position: { x: number; y: number };
  size: { width: number; height: number };
  data: NodeDataMap[T];
};

export type StoredNote = StoredNodeBase<'note'>;
export type StoredLink = StoredNodeBase<'link'>;
export type StoredImage = StoredNodeBase<'image'>;
export type StoredVideo = StoredNodeBase<'video'>;
export type StoredTodo = StoredNodeBase<'todo'>;

export type StoredNode = StoredNote | StoredLink | StoredImage | StoredVideo | StoredTodo;
