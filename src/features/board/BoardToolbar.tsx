import { useRef, useState, type ReactNode } from 'react';
import type { Id } from '../../types';
import { useBoardImages } from './useBoardImages';
import { useAddNode, type CreatableType } from './useAddNode';
import { VideoLinkDialog } from './VideoLinkDialog';
import styles from './BoardToolbar.module.css';

type Tool = {
  label: string;
  icon: ReactNode;
  /** Crea un elemento directamente. */
  type?: CreatableType;
  /** Abre el selector de archivos (imagen). */
  picksFiles?: boolean;
  /** Pide un enlace antes de crear (vídeo). */
  asksLink?: boolean;
};

const icon = (path: ReactNode) => (
  <svg
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {path}
  </svg>
);

const TOOLS: Tool[] = [
  {
    label: 'Nota',
    type: 'note',
    icon: icon(
      <>
        <path d="M5 4h14v10l-6 6H5z" />
        <path d="M13 20v-6h6" />
      </>,
    ),
  },
  {
    label: 'Enlace',
    type: 'link',
    icon: icon(
      <>
        <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
        <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
      </>,
    ),
  },
  {
    label: 'Tareas',
    type: 'todo',
    icon: icon(
      <>
        <rect x="4" y="4" width="5" height="5" rx="1" />
        <path d="m5.2 6.6 1.1 1.1 1.8-2" />
        <path d="M12 6.5h8" />
        <rect x="4" y="14" width="5" height="5" rx="1" />
        <path d="M12 16.5h8" />
      </>,
    ),
  },
  {
    label: 'Imagen',
    picksFiles: true,
    icon: icon(
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="9" cy="10" r="1.6" />
        <path d="m4 18 5-5 4 4 3-3 4 4" />
      </>,
    ),
  },
  {
    label: 'Vídeo',
    asksLink: true,
    icon: icon(
      <>
        <rect x="3" y="5" width="18" height="14" rx="3" />
        <path d="m10 9 5 3-5 3z" />
      </>,
    ),
  },
];

/**
 * Barra vertical a la izquierda: un botón por tipo de elemento. Vive dentro de
 * <ReactFlowProvider>, por eso puede usar las funciones de React Flow.
 */
export function BoardToolbar({
  profileId,
  disabled = false,
}: {
  profileId: Id;
  disabled?: boolean;
}) {
  const addNode = useAddNode();
  const addImages = useBoardImages(profileId);
  const fileInput = useRef<HTMLInputElement>(null);
  const [askingVideo, setAskingVideo] = useState(false);

  return (
    <nav className={styles.toolbar} aria-label="Añadir elemento">
      {TOOLS.map((tool) => {
        const unavailable = !tool.type && !tool.picksFiles && !tool.asksLink;
        return (
          <button
            key={tool.label}
            type="button"
            className={styles.tool}
            disabled={disabled || unavailable}
            title={unavailable ? `${tool.label} (próximamente)` : `Añadir ${tool.label.toLowerCase()}`}
            onClick={() => {
              if (tool.type) addNode(tool.type);
              else if (tool.picksFiles) fileInput.current?.click();
              else if (tool.asksLink) setAskingVideo(true);
            }}
          >
            {tool.icon}
            <span className={styles.label}>{tool.label}</span>
          </button>
        );
      })}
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
          if (files.length) void addImages(files);
        }}
      />
      {askingVideo && (
        <VideoLinkDialog
          onClose={() => setAskingVideo(false)}
          onSubmit={(video) => {
            setAskingVideo(false);
            addNode('video', video);
          }}
        />
      )}
    </nav>
  );
}
