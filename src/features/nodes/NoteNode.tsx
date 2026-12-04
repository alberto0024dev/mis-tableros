import { memo, useEffect, useRef, useState } from 'react';
import { NodeResizer, useReactFlow, type NodeProps } from '@xyflow/react';
import clsx from 'clsx';
import type { AppNode, NoteNode as NoteNodeType } from '../../types';
import { consumeFocusRequest } from './focusRequest';
import { NodeHandles } from './NodeHandles';
import styles from './NoteNode.module.css';

export const NOTE_MIN_WIDTH = 140;
export const NOTE_MIN_HEIGHT = 90;

function NoteNodeBase({ id, data, selected }: NodeProps<NoteNodeType>) {
  const { updateNodeData } = useReactFlow<AppNode>();
  const textRef = useRef<HTMLTextAreaElement>(null);
  // true mientras se escribe (el área de texto tiene el foco).
  const [editing, setEditing] = useState(false);

  // Nota recién creada: lista para escribir.
  useEffect(() => {
    if (consumeFocusRequest(id)) textRef.current?.focus();
  }, [id]);

  // Doble clic = empezar a escribir, con el cursor al final.
  function startEditing() {
    const ta = textRef.current;
    if (!ta) return;
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
  }

  return (
    <div
      className={clsx(styles.note, selected && styles.selected)}
      onDoubleClick={startEditing}
    >
      <NodeResizer
        isVisible={selected}
        minWidth={NOTE_MIN_WIDTH}
        minHeight={NOTE_MIN_HEIGHT}
      />
      <NodeHandles />
      {/* Reposo: el área de texto no recibe el ratón (styles.idle), así que
          pulsar y arrastrar mueve la nota desde cualquier punto; doble clic
          para escribir. Escribiendo (con foco): nodrag deja seleccionar texto
          sin mover la nota y nowheel hace que la rueda desplace el texto en
          vez de hacer zoom. El margen de la nota siempre permite arrastrar. */}
      <textarea
        ref={textRef}
        className={clsx(styles.text, editing ? ['nodrag', 'nowheel', styles.editing] : styles.idle)}
        onFocus={() => setEditing(true)}
        onBlur={() => setEditing(false)}
        aria-label="Texto de la nota"
        placeholder="Escribe aquí..."
        value={data.text}
        onChange={(e) => updateNodeData(id, { text: e.target.value })}
      />
    </div>
  );
}

// memo: React Flow re-renderiza muchos nodos a la vez (zoom, arrastre…).
export const NoteNode = memo(NoteNodeBase);
