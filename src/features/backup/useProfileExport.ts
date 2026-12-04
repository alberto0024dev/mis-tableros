import { useState } from 'react';
import { notify } from '../../components/Toast/toastStore';
import type { Id } from '../../types';
import { exportProfile } from './exportBackup';

/**
 * Exporta el perfil a un ZIP. `percent` es null en reposo y 0–100 mientras se
 * genera. Se usa desde la cabecera: botón normal o entrada del menú.
 */
export function useProfileExport(profileId: Id) {
  const [percent, setPercent] = useState<number | null>(null);

  async function run() {
    if (percent !== null) return;
    setPercent(0);
    try {
      const result = await exportProfile(profileId, setPercent);
      notify(
        `Copia descargada: ${result.fileName} (${result.nodes} elementos, ${result.images} imágenes).`,
      );
    } catch (error) {
      notify(
        error instanceof Error ? `No se pudo exportar: ${error.message}` : 'No se pudo exportar.',
        'error',
      );
    } finally {
      setPercent(null);
    }
  }

  return { percent, run };
}
