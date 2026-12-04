import { memo, useState } from 'react';
import { NodeResizer, useReactFlow, type NodeProps } from '@xyflow/react';
import clsx from 'clsx';
import type { AppNode, VideoNode as VideoNodeType } from '../../types';
import { shortUrl } from '../../utils/url';
import {
  youtubeEmbedUrl,
  youtubeThumbnailUrl,
  youtubeWatchUrl,
} from '../../utils/youtube';
import { NodeHandles } from './NodeHandles';
import { VIDEO_MIN_WIDTH, videoHeightFor } from './videoSize';
import styles from './VideoNode.module.css';

function VideoNodeBase({ id, data, selected }: NodeProps<VideoNodeType>) {
  const { updateNode } = useReactFlow<AppNode>();
  // Estado temporal de la interfaz: al recargar siempre se vuelve a la miniatura.
  const [playing, setPlaying] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);
  const watchUrl = youtubeWatchUrl(data.videoId);

  return (
    <div className={clsx(styles.video, selected && styles.selected)}>
      <NodeResizer
        isVisible={selected}
        keepAspectRatio
        minWidth={VIDEO_MIN_WIDTH}
        minHeight={videoHeightFor(VIDEO_MIN_WIDTH)}
        // Al soltar, ajusta el alto para que el vídeo sea exactamente 16:9.
        onResizeEnd={(_, params) =>
          updateNode(id, {
            width: Math.round(params.width),
            height: videoHeightFor(params.width),
          })
        }
      />

      <NodeHandles />
      {/* clip: recorta el contenido; los anclajes quedan fuera para no cortarse. */}
      <div className={styles.clip}>
      {/* Barra superior: asa para arrastrar. Con el reproductor activo, el
          iframe se queda con el ratón y solo se arrastra desde aquí. */}
      <div className={styles.bar}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" className={styles.icon}>
          <rect x="2" y="5" width="20" height="14" rx="4" fill="currentColor" />
          <path d="m10 9 5 3-5 3z" fill="#fff" />
        </svg>
        <span className={styles.label}>Vídeo de YouTube</span>
        {/* Siempre disponible: hay vídeos que no permiten incrustarse. */}
        <a
          className={clsx('nodrag', styles.action)}
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Abrir en YouTube"
          aria-label="Abrir en YouTube"
        >
          ↗
        </a>
        {playing && (
          <button
            type="button"
            className={clsx('nodrag', styles.action)}
            title="Cerrar el reproductor"
            aria-label="Cerrar el reproductor"
            onClick={() => setPlaying(false)}
          >
            ✕
          </button>
        )}
      </div>

      <div className={styles.stage}>
        {playing ? (
          <iframe
            className={styles.frame}
            src={youtubeEmbedUrl(data.videoId)}
            title="Reproductor de YouTube"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          // Fachada: solo la miniatura y un botón; el reproductor no se carga.
          <>
            {thumbFailed ? (
              <div className={styles.noThumb}>
                <span>Sin conexión o miniatura no disponible</span>
                <span className={styles.noThumbUrl}>{shortUrl(data.url)}</span>
              </div>
            ) : (
              <img
                className={styles.thumb}
                src={youtubeThumbnailUrl(data.videoId)}
                alt=""
                draggable={false}
                onError={() => setThumbFailed(true)}
              />
            )}
            <button
              type="button"
              className={styles.play}
              aria-label="Reproducir vídeo"
              onClick={() => setPlaying(true)}
            >
              <svg viewBox="0 0 68 48" width="68" height="48" aria-hidden="true">
                <rect width="68" height="48" rx="12" fill="#212121" fillOpacity="0.85" />
                <path d="m27 14 18 10-18 10z" fill="#fff" />
              </svg>
            </button>
          </>
        )}
      </div>
      </div>
    </div>
  );
}

export const VideoNode = memo(VideoNodeBase);
