import { useCallback, useEffect } from 'react';
import { useReactFlow, type Edge } from '@xyflow/react';
import { notify } from '../../components/Toast/toastStore';
import { db, deleteImage, saveImage } from '../../db';
import type { AppNode, Id, ImageRecord } from '../../types';
import { isPlaceholderImage } from './boardMapper';
import { EDGE_DEFAULTS } from './edgeOptions';

/**
 * Copiar, pegar y duplicar elementos DENTRO del mismo tablero.
 *
 * Lo copiado es una instantánea (datos, tamaños, flechas entre los copiados e
 * imágenes) que vive en memoria: así se puede pegar aunque el original ya se
 * haya borrado. No pasa a otro tablero (se descarta al salir de él).
 *
 * Con Ctrl+C se deja en el portapapeles del sistema solo una marca propia
 * (tipo MIME personalizado, sin texto): cuando llega el Ctrl+V, si la marca es
 * la nuestra se pegan los elementos; si el usuario copió otra cosa después, la
 * marca ya no está y el pegado normal (texto, enlace, imagen) sigue como siempre.
 */

/** Tipo MIME propio con el que se marca el portapapeles. */
export const CLIPBOARD_MIME = 'application/x-tablero-visual';

/** Campos donde copiar y pegar deben seguir siendo copiar y pegar texto normal. */
const EDITABLE = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]';

/** Desplazamiento de las copias respecto al original, para que no se tapen. */
const OFFSET = 32;

type ImageCopy = Pick<ImageRecord, 'blob' | 'mimeType' | 'originalWidth' | 'originalHeight'>;

type SnapshotNode = {
  id: Id;
  type: AppNode['type'];
  position: { x: number; y: number };
  width: number | undefined;
  height: number | undefined;
  data: AppNode['data'];
};

type SnapshotEdge = Pick<Edge, 'source' | 'target' | 'sourceHandle' | 'targetHandle'>;

type Snapshot = {
  nodes: SnapshotNode[];
  edges: SnapshotEdge[];
  /** Imágenes usadas, por el id de imagen original. */
  images: Map<Id, ImageCopy>;
};

type ClipboardState = {
  profileId: Id;
  marker: string;
  /** Se calcula en segundo plano al copiar (hay que leer imágenes de la base de datos). */
  snapshot: Promise<Snapshot>;
  /** Cuántas veces se ha pegado: cada pegado se desplaza un poco más. */
  pastes: number;
};

let clipboard: ClipboardState | null = null;

async function takeSnapshot(nodes: AppNode[], edges: Edge[]): Promise<Snapshot> {
  const ids = new Set(nodes.map((n) => n.id));
  const images = new Map<Id, ImageCopy>();
  for (const node of nodes) {
    if (node.type !== 'image') continue;
    const record = await db.images.get(node.data.imageId);
    if (record) {
      images.set(record.id, {
        blob: record.blob,
        mimeType: record.mimeType,
        originalWidth: record.originalWidth,
        originalHeight: record.originalHeight,
      });
    }
  }
  return {
    nodes: nodes
      // Un elemento imagen cuya imagen no existe no se puede copiar.
      .filter((n) => n.type !== 'image' || images.has(n.data.imageId))
      .map((n) => ({
        id: n.id,
        type: n.type,
        position: { x: n.position.x, y: n.position.y },
        width: n.width ?? n.measured?.width,
        height: n.height ?? n.measured?.height,
        data: structuredClone(n.data),
      })),
    // Solo las flechas que unen dos elementos copiados.
    edges: edges
      .filter((e) => ids.has(e.source) && ids.has(e.target))
      .map((e) => ({
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle ?? null,
        targetHandle: e.targetHandle ?? null,
      })),
    images,
  };
}

export function useNodeClipboard(profileId: Id) {
  const { getNodes, getEdges, addNodes, addEdges, updateNode } = useReactFlow<AppNode, Edge>();

  /** Crea copias nuevas (ids nuevos, imágenes nuevas) desplazadas `shift` px, y las deja seleccionadas. */
  const insert = useCallback(
    async (snapshot: Snapshot, shift: number) => {
      if (snapshot.nodes.length === 0) return;
      const idMap = new Map<Id, Id>();
      const newImageIds: Id[] = [];
      const created: AppNode[] = [];

      try {
        for (const source of snapshot.nodes) {
          const newId = crypto.randomUUID();
          idMap.set(source.id, newId);
          let data = structuredClone(source.data);
          if (source.type === 'image') {
            // Cada copia tiene SU PROPIA imagen: borrar una nunca afecta a la otra.
            const original = snapshot.images.get((source.data as { imageId: Id }).imageId)!;
            const imageId = crypto.randomUUID();
            await saveImage({ id: imageId, profileId, ...original });
            newImageIds.push(imageId);
            data = { ...(data as object), imageId } as AppNode['data'];
          }
          created.push({
            id: newId,
            type: source.type,
            position: { x: source.position.x + shift, y: source.position.y + shift },
            ...(source.width && source.height ? { width: source.width, height: source.height } : {}),
            selected: true,
            data,
          } as AppNode);
        }
      } catch (error) {
        // Sin dejar imágenes huérfanas si algo falla a medias.
        await Promise.all(newImageIds.map((id) => deleteImage(id).catch(() => undefined)));
        const quota = error instanceof DOMException && error.name === 'QuotaExceededError';
        notify(
          quota
            ? 'No hay espacio suficiente en el navegador para copiar las imágenes.'
            : 'No se pudo copiar el elemento.',
          'error',
        );
        return;
      }

      // Solo las copias quedan seleccionadas.
      getNodes()
        .filter((n) => n.selected)
        .forEach((n) => updateNode(n.id, { selected: false }));
      addNodes(created);
      addEdges(
        snapshot.edges.map((e) => ({
          id: crypto.randomUUID(),
          source: idMap.get(e.source)!,
          target: idMap.get(e.target)!,
          sourceHandle: e.sourceHandle,
          targetHandle: e.targetHandle,
          ...EDGE_DEFAULTS,
        })),
      );
    },
    [profileId, getNodes, addNodes, addEdges, updateNode],
  );

  /** Duplica ahora mismo los elementos con estos ids (menú de clic derecho). */
  const duplicate = useCallback(
    async (ids: Id[]) => {
      const wanted = new Set(ids);
      const nodes = getNodes().filter((n) => wanted.has(n.id) && !isPlaceholderImage(n));
      await insert(await takeSnapshot(nodes, getEdges()), OFFSET);
    },
    [getNodes, getEdges, insert],
  );

  useEffect(() => {
    function onCopy(event: ClipboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.(EDITABLE)) return; // copiando texto de una nota, etc.
      if (window.getSelection()?.toString()) return; // hay texto seleccionado en la página
      const selected = getNodes().filter((n) => n.selected && !isPlaceholderImage(n));
      if (selected.length === 0 || !event.clipboardData) return;

      event.preventDefault();
      const marker = crypto.randomUUID();
      // Solo la marca: pegar fuera de la aplicación no pega nada raro.
      event.clipboardData.setData(CLIPBOARD_MIME, marker);
      clipboard = {
        profileId,
        marker,
        snapshot: takeSnapshot(selected, getEdges()),
        pastes: 0,
      };
    }

    function onPaste(event: ClipboardEvent) {
      const data = event.clipboardData;
      if (!data || !data.types.includes(CLIPBOARD_MIME)) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest?.(EDITABLE)) return;

      event.preventDefault();
      const marker = data.getData(CLIPBOARD_MIME);
      if (!clipboard || clipboard.profileId !== profileId || clipboard.marker !== marker) {
        notify('Los elementos copiados solo se pueden pegar en el mismo tablero.', 'error');
        return;
      }
      const current = clipboard;
      current.pastes += 1;
      void current.snapshot.then((snapshot) => insert(snapshot, OFFSET * current.pastes));
    }

    document.addEventListener('copy', onCopy);
    document.addEventListener('paste', onPaste);
    return () => {
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('paste', onPaste);
      // Al salir del tablero se descarta lo copiado: no pasa a otro tablero.
      if (clipboard?.profileId === profileId) clipboard = null;
    };
  }, [profileId, getNodes, getEdges, insert]);

  return { duplicate };
}
