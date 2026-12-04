import { useRef, useState } from 'react';
import { useReactFlow } from '@xyflow/react';
import { ContextMenu } from '../../components/ContextMenu/ContextMenu';
import type { Id } from '../../types';
import { useAddNode } from './useAddNode';
import { useBoardImages } from './useBoardImages';
import { VideoLinkDialog } from './VideoLinkDialog';

type Point = { x: number; y: number };

type Props = {
  profileId: Id;
  /** Dónde se hizo clic derecho (pantalla). null = menú cerrado. */
  at: Point | null;
  onClose: () => void;
};

/**
 * Menú de clic derecho sobre el tablero: las mismas opciones de la barra de
 * herramientas, en texto, y el elemento se crea donde se hizo clic.
 * Siempre está montado: el selector de archivos y el diálogo del vídeo deben
 * seguir vivos después de que el menú se cierre.
 */
export function BoardContextMenu({ profileId, at, onClose }: Props) {
  const addNode = useAddNode();
  const addImages = useBoardImages(profileId);
  const { screenToFlowPosition } = useReactFlow();
  const fileInput = useRef<HTMLInputElement>(null);
  // Punto elegido, recordado para cuando termine el selector o el diálogo.
  const target = useRef<Point | null>(null);
  const [askingVideo, setAskingVideo] = useState(false);

  const flowPoint = (client: Point) => screenToFlowPosition(client);

  // Se ejecutan al elegir una opción: recuerdan dónde se hizo el clic derecho.
  function addHere(type: 'note' | 'link' | 'todo') {
    if (!at) return;
    target.current = at;
    addNode(type, undefined, flowPoint(at));
  }
  function pickImages() {
    if (!at) return;
    target.current = at;
    fileInput.current?.click();
  }
  function askVideo() {
    if (!at) return;
    target.current = at;
    setAskingVideo(true);
  }

  return (
    <>
      {at && (
        <ContextMenu
          x={at.x}
          y={at.y}
          label="Añadir al tablero"
          onClose={onClose}
          items={[
            { label: 'Añadir nota', onSelect: () => addHere('note') },
            { label: 'Añadir enlace', onSelect: () => addHere('link') },
            { label: 'Añadir tareas', onSelect: () => addHere('todo') },
            { label: 'Añadir imagen…', onSelect: pickImages },
            { label: 'Añadir vídeo…', onSelect: askVideo },
          ]}
        />
      )}

      {/* Selector de archivos del sistema: solo imágenes, varias a la vez. */}
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = ''; // permite elegir de nuevo el mismo archivo
          if (files.length) void addImages(files, target.current);
        }}
      />

      {askingVideo && (
        <VideoLinkDialog
          onClose={() => setAskingVideo(false)}
          onSubmit={(video) => {
            setAskingVideo(false);
            addNode('video', video, target.current ? flowPoint(target.current) : undefined);
          }}
        />
      )}
    </>
  );
}
