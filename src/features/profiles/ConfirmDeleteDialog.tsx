import { Modal } from '../../components/Modal/Modal';
import { Button } from '../../components/Button/Button';
import type { Profile } from '../../types';
import styles from './ProfilesScreen.module.css';

type Props = {
  profile: Profile;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDeleteDialog({ profile, onConfirm, onClose }: Props) {
  return (
    <Modal title="Borrar tablero" onClose={onClose}>
      <p className={styles.warning}>
        Vas a borrar el tablero <strong>{profile.name}</strong>. Se perderá todo
        su tablero (notas, enlaces, imágenes, vídeos y flechas). Esta acción no
        se puede deshacer.
      </p>
      <div className={styles.dialogActions}>
        {/* El foco empieza en Cancelar: la opción segura. */}
        <Button data-autofocus onClick={onClose}>
          Cancelar
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          Borrar tablero
        </Button>
      </div>
    </Modal>
  );
}
