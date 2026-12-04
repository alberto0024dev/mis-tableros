import { memo, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { NodeResizer, useReactFlow, type NodeProps } from '@xyflow/react';
import clsx from 'clsx';
import type { AppNode, TodoItem, TodoNode as TodoNodeType } from '../../types';
import { consumeFocusRequest } from './focusRequest';
import { NodeHandles } from './NodeHandles';
import styles from './TodoNode.module.css';

export const TODO_MIN_WIDTH = 200;
export const TODO_MIN_HEIGHT = 130;
const MAX_ITEMS = 500;
const MAX_TEXT = 500;

function TodoNodeBase({ id, data, selected }: NodeProps<TodoNodeType>) {
  const { updateNodeData } = useReactFlow<AppNode>();
  const [draft, setDraft] = useState('');
  const addRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const { items } = data;
  const doneCount = items.filter((item) => item.done).length;

  // Lista recién creada: lista para escribir la primera tarea.
  useEffect(() => {
    if (consumeFocusRequest(id)) addRef.current?.focus();
  }, [id]);

  const setItems = (next: TodoItem[]) => updateNodeData(id, { items: next });

  function addItem() {
    const text = draft.trim();
    if (!text || items.length >= MAX_ITEMS) return;
    setItems([...items, { id: crypto.randomUUID(), text, done: false }]);
    setDraft('');
    // Que la nueva tarea quede a la vista.
    requestAnimationFrame(() => {
      const list = listRef.current;
      if (list) list.scrollTop = list.scrollHeight;
    });
  }

  function toggle(itemId: string) {
    // Marcar tacha la tarea; volver a marcarla la deja como pendiente (por si te equivocas).
    setItems(items.map((item) => (item.id === itemId ? { ...item, done: !item.done } : item)));
  }

  function editText(itemId: string, text: string) {
    setItems(items.map((item) => (item.id === itemId ? { ...item, text } : item)));
  }

  function remove(itemId: string) {
    setItems(items.filter((item) => item.id !== itemId));
  }

  /** Borrar con Retroceso una tarea ya vacía, como en cualquier lista. */
  function onItemKeyDown(event: KeyboardEvent<HTMLInputElement>, item: TodoItem) {
    if (event.key === 'Backspace' && item.text === '') {
      event.preventDefault();
      remove(item.id);
      addRef.current?.focus();
    }
  }

  return (
    <div className={clsx(styles.todo, selected && styles.selected)}>
      <NodeResizer isVisible={selected} minWidth={TODO_MIN_WIDTH} minHeight={TODO_MIN_HEIGHT} />
      <NodeHandles />

      <div className={styles.header}>
        {/* nodrag: pulsar en el campo no mueve el elemento (se arrastra por el margen). */}
        <input
          className={clsx(styles.title, 'nodrag')}
          value={data.title}
          maxLength={200}
          placeholder="Lista de tareas"
          aria-label="Título de la lista"
          onChange={(e) => updateNodeData(id, { title: e.target.value })}
        />
        {items.length > 0 && (
          <span
            className={styles.counter}
            aria-label={`${doneCount} de ${items.length} tareas completadas`}
          >
            {doneCount}/{items.length}
          </span>
        )}
      </div>

      {/* nowheel: con la rueda sobre la lista se desplaza la lista, no se hace zoom. */}
      <ul ref={listRef} className={clsx(styles.list, 'nowheel')} aria-label="Tareas">
        {items.map((item) => (
          <li key={item.id} className={clsx(styles.item, item.done && styles.done)}>
            <input
              type="checkbox"
              className={clsx(styles.check, 'nodrag')}
              checked={item.done}
              onChange={() => toggle(item.id)}
              aria-label={item.done ? `Marcar como pendiente: ${item.text}` : `Marcar como hecha: ${item.text}`}
            />
            <input
              className={clsx(styles.text, 'nodrag')}
              value={item.text}
              maxLength={MAX_TEXT}
              aria-label="Texto de la tarea"
              onChange={(e) => editText(item.id, e.target.value)}
              onKeyDown={(e) => onItemKeyDown(e, item)}
            />
            <button
              type="button"
              className={clsx(styles.remove, 'nodrag')}
              onClick={() => remove(item.id)}
              aria-label={`Borrar tarea: ${item.text || 'vacía'}`}
              title="Borrar tarea"
            >
              ×
            </button>
          </li>
        ))}
      </ul>

      <input
        ref={addRef}
        className={clsx(styles.add, 'nodrag')}
        value={draft}
        maxLength={MAX_TEXT}
        placeholder={items.length >= MAX_ITEMS ? 'Lista llena' : '+ Añadir tarea'}
        disabled={items.length >= MAX_ITEMS}
        aria-label="Añadir tarea"
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            addItem();
          }
        }}
      />
    </div>
  );
}

// memo: React Flow re-renderiza muchos nodos a la vez (zoom, arrastre…).
export const TodoNode = memo(TodoNodeBase);
