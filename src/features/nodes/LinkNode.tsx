import { memo, useEffect, useRef, useState, type FormEvent } from 'react';
import { NodeResizer, useReactFlow, type NodeProps } from '@xyflow/react';
import clsx from 'clsx';
import type { AppNode, LinkNode as LinkNodeType } from '../../types';
import { getDomain, normalizeUrl, shortUrl } from '../../utils/url';
import { consumeFocusRequest } from './focusRequest';
import { NodeHandles } from './NodeHandles';
import styles from './LinkNode.module.css';

export const LINK_MIN_WIDTH = 180;
export const LINK_MIN_HEIGHT = 72;

function LinkNodeBase({ id, data, selected }: NodeProps<LinkNodeType>) {
  const { updateNodeData } = useReactFlow<AppNode>();
  // Sin URL (enlace recién creado) se empieza en el formulario.
  const [editing, setEditing] = useState(!data.url);
  const [urlDraft, setUrlDraft] = useState(data.url);
  const [titleDraft, setTitleDraft] = useState(data.title ?? '');
  const [error, setError] = useState<string | null>(null);
  const urlRef = useRef<HTMLInputElement>(null);
  const focusOnEdit = useRef(false);

  useEffect(() => {
    if (!editing) return;
    if (focusOnEdit.current || consumeFocusRequest(id)) {
      urlRef.current?.focus();
      urlRef.current?.select();
      focusOnEdit.current = false;
    }
  }, [editing, id]);

  function startEditing() {
    setUrlDraft(data.url);
    setTitleDraft(data.title ?? '');
    setError(null);
    focusOnEdit.current = true;
    setEditing(true);
  }

  function cancelEditing() {
    setError(null);
    setEditing(false);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const url = normalizeUrl(urlDraft);
    if (!url) {
      setError('No es una dirección válida. Prueba con https://ejemplo.com');
      urlRef.current?.focus();
      return;
    }
    updateNodeData(id, { url, title: titleDraft.trim() });
    setError(null);
    setEditing(false);
  }

  return (
    <div
      className={clsx(styles.link, selected && styles.selected)}
      // Doble clic en el borde (fuera del enlace) = editar.
      onDoubleClick={(e) => {
        if (!editing && !(e.target as HTMLElement).closest('a, button')) {
          startEditing();
        }
      }}
    >
      <NodeResizer
        isVisible={selected}
        minWidth={LINK_MIN_WIDTH}
        minHeight={LINK_MIN_HEIGHT}
      />

      <NodeHandles />
      {/* clip: contenido con desplazamiento; los anclajes quedan fuera. */}
      <div className={styles.clip}>
      {editing ? (
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <label className={styles.label}>
            Dirección (URL)
            <input
              ref={urlRef}
              className={clsx('nodrag', styles.input)}
              value={urlDraft}
              onChange={(e) => {
                setUrlDraft(e.target.value);
                setError(null);
              }}
              placeholder="https://ejemplo.com"
              autoComplete="off"
              aria-invalid={error !== null}
            />
          </label>
          <label className={styles.label}>
            Título (opcional)
            <input
              className={clsx('nodrag', styles.input)}
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              autoComplete="off"
            />
          </label>
          {error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}
          <div className={clsx('nodrag', styles.actions)}>
            <button type="submit" className={styles.primary}>
              Guardar
            </button>
            {data.url && (
              <button type="button" className={styles.secondary} onClick={cancelEditing}>
                Cancelar
              </button>
            )}
          </div>
        </form>
      ) : (
        <div className={styles.view}>
          {/* Clic = abre en pestaña nueva, sin dar acceso a esta app (noopener).
              Arrastrar desde aquí mueve el elemento: draggable={false} evita
              que el navegador inicie su propio arrastre de enlaces. */}
          <a
            className={styles.anchor}
            href={data.url}
            target="_blank"
            rel="noopener noreferrer"
            draggable={false}
          >
            <span className={styles.title}>{data.title || getDomain(data.url)}</span>
            <span className={styles.address}>{shortUrl(data.url)}</span>
          </a>
          <button
            type="button"
            className={clsx('nodrag', styles.edit)}
            onClick={startEditing}
            aria-label="Editar enlace"
            title="Editar enlace"
          >
            ✎
          </button>
        </div>
      )}
      </div>
    </div>
  );
}

export const LinkNode = memo(LinkNodeBase);
