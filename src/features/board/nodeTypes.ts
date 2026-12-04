import type { NodeTypes } from '@xyflow/react';
import { NoteNode } from '../nodes/NoteNode';
import { LinkNode } from '../nodes/LinkNode';
import { ImageNode } from '../nodes/ImageNode';
import { VideoNode } from '../nodes/VideoNode';
import { TodoNode } from '../nodes/TodoNode';

/**
 * Tipos de nodo registrados. DEBE estar fuera de los componentes: si se crea
 * dentro, React Flow lo ve como un objeto nuevo en cada render y avisa/re-monta.
 */
export const nodeTypes = {
  note: NoteNode,
  link: LinkNode,
  image: ImageNode,
  video: VideoNode,
  todo: TodoNode,
} satisfies NodeTypes;
