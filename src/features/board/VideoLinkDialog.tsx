import { useId, useState, type FormEvent } from 'react';
import { Button } from '../../components/Button/Button';
import { Modal } from '../../components/Modal/Modal';
import { resolveYouTubeLink } from '../../utils/youtube';
import styles from './VideoLinkDialog.module.css';

type Props = {
  onSubmit: (video: { videoId: string; url: string }) => void;
  onClose: () => void;
};

/** Pide el enlace de un vídeo de YouTube y avisa si no es de YouTube. */
export function VideoLinkDialog({ onSubmit, onClose }: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();
  const errorId = useId();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) {
      setError('Pega o escribe un enlace.');
      return;
    }
    const video = resolveYouTubeLink(text);
    if (!video) {
      setError('El enlace no es de YouTube.');
      return;
    }
    onSubmit(video);
  }

  return (
    <Modal title="Añadir vídeo de YouTube" onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor={inputId} className={styles.label}>
          Enlace del vídeo
        </label>
        <input
          id={inputId}
          data-autofocus
          className={styles.input}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
          placeholder="https://www.youtube.com/watch?v=…"
          autoComplete="off"
          aria-invalid={error !== null}
          aria-describedby={error ? errorId : undefined}
        />
        <p id={errorId} role="alert" className={styles.error}>
          {error ?? ''}
        </p>
        <div className={styles.actions}>
          <Button onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="primary">
            Añadir
          </Button>
        </div>
      </form>
    </Modal>
  );
}
