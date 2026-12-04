import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { FitText } from '../../components/FitText/FitText';
import { OverflowMenu } from '../../components/OverflowMenu/OverflowMenu';
import type { Profile } from '../../types';
import { profileTone } from '../../utils/profileColor';
import styles from './ProfileCard.module.css';

type Props = {
  profile: Profile;
  lastUsed: string;
  onOpen: () => void;
  onRename: () => void;
  onChangeCover: () => void;
  onRemoveCover: () => void;
  onDelete: () => void;
};

/** Dirección temporal (blob:) para mostrar la portada; se libera al cambiar o desmontar. */
function useCoverUrl(cover: Blob | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!cover) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    // Asíncrono a propósito: el estado se actualiza fuera del cuerpo del efecto.
    void Promise.resolve().then(() => {
      if (cancelled) return;
      objectUrl = URL.createObjectURL(cover);
      setUrl(objectUrl);
    });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [cover]);
  return cover ? url : null;
}

/**
 * Tarjeta de un perfil: color propio (según su id) con el nombre a todo tamaño,
 * o la imagen elegida de fondo. Las acciones secundarias van en el menú "⋯".
 */
export function ProfileCard({
  profile,
  lastUsed,
  onOpen,
  onRename,
  onChangeCover,
  onRemoveCover,
  onDelete,
}: Props) {
  const coverUrl = useCoverUrl(profile.cover);
  const hasCover = Boolean(profile.cover);

  return (
    <li
      className={clsx(styles.card, styles[`tone${profileTone(profile.id)}`], hasCover && styles.withCover)}
    >
      <button type="button" className={styles.open} onClick={onOpen}>
        {coverUrl && (
          <>
            {/* Fondo: la misma imagen ampliada y desenfocada, para rellenar las bandas. */}
            <img className={styles.coverBlur} src={coverUrl} alt="" aria-hidden="true" draggable={false} />
            {/* Imagen entera, sin recortar. */}
            <img className={styles.cover} src={coverUrl} alt="" draggable={false} />
          </>
        )}
        <FitText text={profile.name} className={styles.title} />
        <span className={styles.meta}>Último uso: {lastUsed}</span>
      </button>
      <OverflowMenu
        tone="overlay"
        className={styles.menu}
        label={`Más acciones de ${profile.name}`}
        items={[
          { label: 'Renombrar', onSelect: onRename },
          { label: hasCover ? 'Cambiar imagen' : 'Poner imagen', onSelect: onChangeCover },
          ...(hasCover ? [{ label: 'Quitar imagen', onSelect: onRemoveCover }] : []),
          { label: 'Borrar', onSelect: onDelete, danger: true },
        ]}
      />
    </li>
  );
}
