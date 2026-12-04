import { useCallback } from 'react';
import { useReactFlow, useReactFlowStoreApi } from '@xyflow/react';
import { notify } from '../../components/Toast/toastStore';
import { deleteImage } from '../../db';
import type { AppNode, Id } from '../../types';
import {
  ImageImportError,
  importImage,
  validateImageFile,
} from '../../utils/importImage';

/** Tamaño inicial cómodo: ~320 px de ancho, sin pasar de 480 de alto. */
const INITIAL_WIDTH = 320;
const MAX_INITIAL_HEIGHT = 480;
const PLACEHOLDER_HEIGHT = 240;
/** Separación entre imágenes colocadas una al lado de otra. */
const GAP = 24;

function initialSize(aspectRatio: number) {
  let width = INITIAL_WIDTH;
  let height = width / aspectRatio;
  if (height > MAX_INITIAL_HEIGHT) {
    height = MAX_INITIAL_HEIGHT;
    width = height * aspectRatio;
  }
  return { width: Math.round(width), height: Math.round(height) };
}

/**
 * Añade imágenes al tablero, vengan de donde vengan (selector de archivos,
 * pegado o arrastrar y soltar): todas pasan por importImage (flujo común) y
 * aquí se crea el elemento, con un indicador de carga mientras se procesa.
 */
export function useBoardImages(profileId: Id) {
  const { addNodes, getNode, getNodes, updateNode, updateNodeData, deleteElements, screenToFlowPosition } =
    useReactFlow<AppNode>();
  const store = useReactFlowStoreApi();

  /**
   * @param files archivos candidatos
   * @param clientPoint punto de pantalla donde centrar el grupo; sin él, el
   *                    centro de lo que se ve ahora.
   */
  return useCallback(
    async (files: File[], clientPoint?: { x: number; y: number } | null) => {
      // 1. Avisar de los archivos no válidos y quedarse con los buenos.
      const valid: File[] = [];
      for (const file of files) {
        const problem = validateImageFile(file);
        if (problem) notify(problem, 'error');
        else valid.push(file);
      }
      if (valid.length === 0) return;

      // Punto central, en coordenadas del tablero.
      let center: { x: number; y: number };
      if (clientPoint) {
        center = screenToFlowPosition(clientPoint);
      } else {
        const { width, height, transform } = store.viewportStore.getState();
        const [tx, ty, zoom] = transform;
        center = { x: (width / 2 - tx) / zoom, y: (height / 2 - ty) / zoom };
      }

      // Varias a la vez: una al lado de otra, centradas en ese punto.
      const totalWidth = valid.length * INITIAL_WIDTH + (valid.length - 1) * GAP;
      const startX = center.x - totalWidth / 2;
      const y = center.y - PLACEHOLDER_HEIGHT / 2;

      const items = valid.map((file, i) => ({
        file,
        id: crypto.randomUUID(),
        x: startX + i * (INITIAL_WIDTH + GAP),
      }));

      // Solo lo nuevo queda seleccionado.
      getNodes()
        .filter((n) => n.selected)
        .forEach((n) => updateNode(n.id, { selected: false }));

      // Elementos provisionales con indicador de carga (imageId vacío).
      addNodes(
        items.map(
          ({ id, x }) =>
            ({
              id,
              type: 'image',
              position: { x, y },
              width: INITIAL_WIDTH,
              height: PLACEHOLDER_HEIGHT,
              selected: true,
              data: { imageId: '', aspectRatio: INITIAL_WIDTH / PLACEHOLDER_HEIGHT },
            }) as AppNode,
        ),
      );

      // 2–5. Procesar de una en una (menos memoria) y completar cada elemento.
      for (const { file, id } of items) {
        try {
          const image = await importImage(file, profileId);

          // Si el usuario borró el elemento mientras se procesaba, no dejar
          // la imagen huérfana en la base de datos.
          if (!getNode(id)) {
            await deleteImage(image.imageId);
            continue;
          }
          const size = initialSize(image.aspectRatio);
          updateNodeData(id, { imageId: image.imageId, aspectRatio: image.aspectRatio });
          updateNode(id, { width: size.width, height: size.height });
        } catch (error) {
          void deleteElements({ nodes: [{ id }] });
          notify(
            error instanceof ImageImportError
              ? error.message
              : `No se pudo añadir «${file.name}».`,
            'error',
          );
        }
      }
    },
    [
      profileId,
      addNodes,
      getNode,
      getNodes,
      updateNode,
      updateNodeData,
      deleteElements,
      screenToFlowPosition,
      store,
    ],
  );
}
