import { memo, useState } from 'react';
import { NodeResizer, useViewportStore, type NodeProps } from '@xyflow/react';
import clsx from 'clsx';
import { ImageViewer } from '../../components/ImageViewer/ImageViewer';
import { useImageUrl } from '../../hooks/useImageUrl';
import type { ImageNode as ImageNodeType } from '../../types';
import { LOW_DETAIL_ZOOM } from './lowDetail';
import { NodeHandles } from './NodeHandles';
import styles from './ImageNode.module.css';

export const IMAGE_MIN_WIDTH = 60;

function ImageNodeBase({ data, selected }: NodeProps<ImageNodeType>) {
  // imageId vacío = todavía procesándose (no se guarda hasta tener imagen).
  const processing = !data.imageId;
  // Con muy poco zoom no se carga ni se dibuja la imagen: un rectángulo gris basta.
  // El selector devuelve un booleano, así que solo se re-renderiza al cruzar el umbral.
  const lowDetail = useViewportStore((state) => state.transform[2] < LOW_DETAIL_ZOOM);
  // Un id vacío hace que no se lea de la base de datos y se libere la ya cargada.
  const url = useImageUrl(lowDetail ? '' : data.imageId);
  const [viewing, setViewing] = useState(false);

  return (
    <div
      className={clsx(styles.image, selected && styles.selected)}
      onDoubleClick={() => url && setViewing(true)}
    >
      <NodeResizer
        isVisible={selected && !processing}
        keepAspectRatio
        minWidth={IMAGE_MIN_WIDTH}
        minHeight={IMAGE_MIN_WIDTH / data.aspectRatio}
      />
      {!processing && <NodeHandles />}
      {/* clip: recorta la imagen; los anclajes quedan fuera para no cortarse. */}
      <div className={styles.clip}>
      {!processing && lowDetail ? (
        <div className={styles.placeholder} aria-hidden="true" />
      ) : processing || !url ? (
        <div className={styles.loading} role="status">
          <span className={styles.spinner} aria-hidden="true" />
          <span>{processing ? 'Procesando…' : 'Cargando…'}</span>
        </div>
      ) : (
        <img className={styles.img} src={url} alt="" draggable={false} />
      )}
      </div>
      {viewing && url && (
        <ImageViewer src={url} alt="Imagen ampliada" onClose={() => setViewing(false)} />
      )}
    </div>
  );
}

export const ImageNode = memo(ImageNodeBase);
