import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Button } from '../../components/Button/Button';
import { notify } from '../../components/Toast/toastStore';
import { ThemeToggle } from '../../components/ThemeToggle/ThemeToggle';
import {
  createProfile,
  deleteProfile,
  listProfiles,
  renameProfile,
  setProfileCover,
} from '../../db';
import type { Id, Profile } from '../../types';
import { importCover } from '../../utils/importCover';
import { suggestProfileName } from '../../utils/profileName';
import { ExportAllButton } from '../backup/ExportAllButton';
import { ImportButton } from '../backup/ImportButton';
import { ProfileCard } from './ProfileCard';
import { ProfileNameDialog } from './ProfileNameDialog';
import { ConfirmDeleteDialog } from './ConfirmDeleteDialog';
import styles from './ProfilesScreen.module.css';

type Props = {
  onOpen: (id: Id) => void;
};

type Dialog =
  | { kind: 'create' }
  | { kind: 'rename'; profile: Profile }
  | { kind: 'delete'; profile: Profile }
  | null;

const dateFormat = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function ProfilesScreen({ onOpen }: Props) {
  const profiles = useLiveQuery(listProfiles, []);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [error, setError] = useState<string | null>(null);
  // Perfil al que se le está eligiendo imagen (el selector de archivos es único).
  const coverTarget = useRef<Id | null>(null);
  const coverInput = useRef<HTMLInputElement>(null);

  // Mientras Dexie responde no se pinta nada (evita parpadear el estado vacío).
  if (!profiles) return null;

  async function run(action: () => Promise<unknown>) {
    try {
      setError(null);
      await action();
    } catch {
      setError('No se pudo completar la operación. Inténtalo de nuevo.');
    }
  }

  async function applyCover(file: File) {
    const id = coverTarget.current;
    coverTarget.current = null;
    if (!id) return;
    try {
      await setProfileCover(id, await importCover(file));
    } catch (e) {
      notify(e instanceof Error ? e.message : 'No se pudo poner la imagen.', 'error');
    }
  }

  return (
    <main className={styles.screen}>
      <div className={styles.content}>
      <header className={styles.header}>
        <h1 className={styles.title}>Mis tableros</h1>
        <div className={styles.headerActions}>
          <ThemeToggle />
          <ImportButton />
          <ExportAllButton disabled={profiles.length === 0} />
          <Button variant="primary" onClick={() => setDialog({ kind: 'create' })}>
            + Nuevo tablero
          </Button>
        </div>
      </header>

      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}

      {profiles.length === 0 ? (
        <section className={styles.empty}>
          <h2>Aún no tienes ningún tablero</h2>
          <p>
            Aquí aparecerán tus tableros. Crea el primero para empezar.
          </p>
          <Button variant="primary" onClick={() => setDialog({ kind: 'create' })}>
            Crear mi primer tablero
          </Button>
        </section>
      ) : (
        <ul className={styles.list} aria-label="Tableros">
          {profiles.map((p) => (
            <ProfileCard
              key={p.id}
              profile={p}
              lastUsed={dateFormat.format(p.lastUsedAt)}
              onOpen={() => onOpen(p.id)}
              onRename={() => setDialog({ kind: 'rename', profile: p })}
              onChangeCover={() => {
                coverTarget.current = p.id;
                coverInput.current?.click();
              }}
              onRemoveCover={() => void run(() => setProfileCover(p.id, null))}
              onDelete={() => setDialog({ kind: 'delete', profile: p })}
            />
          ))}
        </ul>
      )}

      {/* Selector de archivos para la portada: solo una imagen. */}
      <input
        ref={coverInput}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ''; // permite elegir de nuevo el mismo archivo
          if (file) void applyCover(file);
          else coverTarget.current = null;
        }}
      />

      {dialog?.kind === 'create' && (
        <ProfileNameDialog
          title="Nuevo tablero"
          submitLabel="Crear"
          initialName={suggestProfileName(profiles)}
          profiles={profiles}
          onClose={() => setDialog(null)}
          onSubmit={(name) => {
            setDialog(null);
            void run(() => createProfile(name));
          }}
        />
      )}

      {dialog?.kind === 'rename' && (
        <ProfileNameDialog
          title="Renombrar tablero"
          submitLabel="Guardar"
          initialName={dialog.profile.name}
          profiles={profiles}
          ignoreId={dialog.profile.id}
          onClose={() => setDialog(null)}
          onSubmit={(name) => {
            const id = dialog.profile.id;
            setDialog(null);
            void run(() => renameProfile(id, name));
          }}
        />
      )}

      {dialog?.kind === 'delete' && (
        <ConfirmDeleteDialog
          profile={dialog.profile}
          onClose={() => setDialog(null)}
          onConfirm={() => {
            const id = dialog.profile.id;
            setDialog(null);
            void run(() => deleteProfile(id));
          }}
        />
      )}
      </div>
    </main>
  );
}
