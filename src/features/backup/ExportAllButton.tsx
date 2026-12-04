import { useState } from 'react';
import { Button } from '../../components/Button/Button';
import { notify } from '../../components/Toast/toastStore';
import { exportAllProfiles } from './exportBackup';

/** Exporta todos los perfiles en un solo ZIP (una carpeta por perfil). */
export function ExportAllButton({ disabled }: { disabled?: boolean }) {
  const [percent, setPercent] = useState<number | null>(null);

  async function handleClick() {
    setPercent(0);
    try {
      const r = await exportAllProfiles(setPercent);
      notify(`Copia descargada: ${r.fileName} (${r.profiles} tableros, ${r.nodes} elementos, ${r.images} imágenes).`);
    } catch (error) {
      notify(
        error instanceof Error ? `No se pudo exportar: ${error.message}` : 'No se pudo exportar.',
        'error',
      );
    } finally {
      setPercent(null);
    }
  }

  return (
    <Button
      onClick={handleClick}
      disabled={disabled || percent !== null}
      aria-busy={percent !== null}
      title="Descargar una copia de seguridad de todos los tableros (un ZIP)"
    >
      {percent === null ? 'Exportar todo' : `Exportando… ${percent} %`}
    </Button>
  );
}
