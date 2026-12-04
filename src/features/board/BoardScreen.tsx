import { useState } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Button } from '../../components/Button/Button';
import { ThemeToggle } from '../../components/ThemeToggle/ThemeToggle';
import { OverflowMenu } from '../../components/OverflowMenu/OverflowMenu';
import { getProfile, getProfileSize } from '../../db';
import type { Id } from '../../types';
import { formatBytes } from '../../utils/formatBytes';
import { ExportProfileButton } from '../backup/ExportProfileButton';
import { LastBackup } from '../backup/LastBackup';
import { useProfileExport } from '../backup/useProfileExport';
import { Board } from './Board';
import { BoardToolbar } from './BoardToolbar';
import { SaveIndicator } from './SaveIndicator';
import { useBoardData } from './useBoardData';
import type { SaveStatus } from './useBoardPersistence';
import styles from './BoardScreen.module.css';

type Props = {
  profileId: Id;
  /** Vuelve a la lista de perfiles. */
  onExit: () => void;
};

export function BoardScreen({ profileId, onExit }: Props) {
  const profile = useLiveQuery(() => getProfile(profileId), [profileId]);
  const { status, data, retry } = useBoardData(profileId);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const exporter = useProfileExport(profileId);
  // Peso del tablero: se recalcula solo cuando cambian sus datos o imágenes.
  const sizeBytes = useLiveQuery(() => getProfileSize(profileId), [profileId]);
  const sizeText = sizeBytes === undefined ? null : formatBytes(sizeBytes);

  return (
    // El proveedor envuelve cabecera y tablero: así la barra de herramientas
    // puede usar las funciones de React Flow. La key lo reinicia por perfil.
    <ReactFlowProvider key={profileId}>
      <div className={styles.screen}>
        <header className={styles.header}>
          <div className={styles.left}>
            <Button variant="ghost" className={styles.secondary} onClick={onExit}>
              ← Mis tableros
            </Button>
            <h1 className={styles.name} title={profile?.name}>
              {profile?.name ?? ''}
            </h1>
          </div>
          {/* Centro de la cabecera: cuánto ocupa este tablero. */}
          <div className={styles.center}>
            {sizeText && (
              <span
                className={styles.size}
                title="Espacio que ocupa este tablero en tu navegador (imágenes y datos)"
              >
                Peso del tablero: <strong className={styles.sizeValue}>{sizeText}</strong>
              </span>
            )}
          </div>
          <div className={styles.right}>
            <LastBackup at={profile?.lastExportedAt} />
            <SaveIndicator status={saveStatus} />
            <ExportProfileButton
              className={styles.secondary}
              percent={exporter.percent}
              onExport={() => void exporter.run()}
            />
            <ThemeToggle />
            {/* Ventana pequeña: las acciones secundarias pasan a este menú. */}
            <OverflowMenu
              className={styles.menu}
              label="Más acciones"
              items={[
                ...(sizeText ? [{ label: `Peso del tablero: ${sizeText}`, onSelect: () => undefined, disabled: true }] : []),
                { label: 'Ir a Mis tableros', onSelect: onExit },
                {
                  label:
                    exporter.percent === null ? 'Exportar tablero' : `Exportando… ${exporter.percent} %`,
                  onSelect: () => void exporter.run(),
                  disabled: exporter.percent !== null,
                },
              ]}
            />
          </div>
        </header>
        <div className={styles.body}>
          <BoardToolbar profileId={profileId} disabled={status !== 'ready'} />
          <main className={styles.canvas}>
            {status === 'loading' && (
              <div className={styles.message} role="status">
                <span className={styles.spinner} aria-hidden="true" />
                Cargando tablero…
              </div>
            )}
            {status === 'error' && (
              <div className={styles.message} role="alert">
                <p>No se pudo cargar este tablero.</p>
                <Button variant="primary" onClick={retry}>
                  Reintentar
                </Button>
              </div>
            )}
            {data && (
              // key: al cambiar de perfil se vacía el tablero anterior antes de montar el nuevo.
              <Board
                key={profileId}
                profileId={profileId}
                initial={data}
                onSaveStatusChange={setSaveStatus}
              />
            )}
          </main>
        </div>
      </div>
    </ReactFlowProvider>
  );
}
