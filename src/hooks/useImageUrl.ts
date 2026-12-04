import { useEffect, useState } from 'react';
import { getImageBlob } from '../db';
import type { Id } from '../types';

/**
 * Lee la imagen de la base de datos por su id y crea una dirección temporal
 * (blob:) para mostrarla. La libera al desaparecer el componente o cambiar de
 * imagen, para no gastar memoria. Devuelve null mientras carga (o si falla).
 */
export function useImageUrl(imageId: Id): string | null {
  const [result, setResult] = useState<{ id: Id; url: string } | null>(null);

  useEffect(() => {
    if (!imageId) return;
    let cancelled = false;
    let objectUrl: string | null = null;

    getImageBlob(imageId)
      .then((blob) => {
        if (cancelled || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setResult({ id: imageId, url: objectUrl });
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageId]);

  // Si cambió el id, la URL anterior ya no vale.
  return result && result.id === imageId ? result.url : null;
}
