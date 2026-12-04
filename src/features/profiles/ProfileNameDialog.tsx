import { useId, useState, type FormEvent } from 'react';
import { Modal } from '../../components/Modal/Modal';
import { Button } from '../../components/Button/Button';
import type { Id, Profile } from '../../types';
import { validateProfileName } from '../../utils/profileName';
import styles from './ProfilesScreen.module.css';

type Props = {
  title: string;
  submitLabel: string;
  initialName: string;
  /** Perfiles existentes, para avisar de nombres duplicados. */
  profiles: Profile[];
  /** Perfil que se renombra (no cuenta como duplicado de sí mismo). */
  ignoreId?: Id;
  onSubmit: (name: string) => void;
  onClose: () => void;
};

export function ProfileNameDialog({
  title,
  submitLabel,
  initialName,
  profiles,
  ignoreId,
  onSubmit,
  onClose,
}: Props) {
  const [name, setName] = useState(initialName);
  const [touched, setTouched] = useState(false);
  const inputId = useId();
  const errorId = useId();

  const error = validateProfileName(name, profiles, ignoreId);
  const showError = touched && error !== null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (error === null) onSubmit(name.trim());
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor={inputId} className={styles.label}>
          Nombre del tablero
        </label>
        <input
          id={inputId}
          data-autofocus
          className={styles.input}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setTouched(true);
          }}
          onFocus={(e) => e.currentTarget.select()}
          autoComplete="off"
          aria-invalid={showError}
          aria-describedby={showError ? errorId : undefined}
        />
        <p id={errorId} role="alert" className={styles.error}>
          {showError ? error : ''}
        </p>
        <div className={styles.dialogActions}>
          <Button onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="primary" disabled={showError}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
