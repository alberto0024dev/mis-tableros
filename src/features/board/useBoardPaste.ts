import { useEffect } from 'react';
import type { Id } from '../../types';
import { classifyPastedText } from '../../utils/pastedText';
import { getBoardPointer } from './boardPointer';
import { CLIPBOARD_MIME } from './useNodeClipboard';
import { useAddNode } from './useAddNode';
import { useBoardImages } from './useBoardImages';

/** Campos donde pegar debe seguir siendo pegar texto normal. */
const EDITABLE = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]';

/**
 * Pegar en el tablero (fuera de una nota o formulario) crea un elemento:
 * imagen -> imagen (donde está el cursor), YouTube -> vídeo,
 * otra URL -> enlace, texto normal -> nota.
 */
export function useBoardPaste(profileId: Id) {
  const addNode = useAddNode();
  const addImages = useBoardImages(profileId);

  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.(EDITABLE)) return; // pegando dentro de una nota, etc.

      const data = e.clipboardData;
      if (!data) return;
      if (data.types.includes(CLIPBOARD_MIME)) return; // elementos copiados del tablero: los pega useNodeClipboard

      // Imagen en el portapapeles (p. ej. una captura de pantalla).
      const images = Array.from(data.files).filter((f) => f.type.startsWith('image/'));
      if (images.length > 0) {
        e.preventDefault();
        void addImages(images, getBoardPointer());
        return;
      }
      if (data.files.length > 0) return; // otros archivos: no se hace nada

      const content = classifyPastedText(data.getData('text/plain'));
      if (!content) return;
      e.preventDefault();

      switch (content.kind) {
        case 'youtube':
          addNode('video', { videoId: content.videoId, url: content.url });
          break;
        case 'link':
          addNode('link', { url: content.url, title: '' });
          break;
        case 'note':
          addNode('note', { text: content.text });
          break;
      }
    }

    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [addNode, addImages]);
}
