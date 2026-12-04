import { useRef, useState } from 'react';
import { Button } from '../../components/Button/Button';
import { notify } from '../../components/Toast/toastStore';
import { BackupError, importBackup } from './importBackup';

/** Importar una copia (ZIP): abre el selector y crea perfiles NUEVOS. */
export function ImportButton() {
  const input = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

  async function handleFile(file: File) {
    setImporting(true);
    try {
      const { profiles } = await importBackup(file);
      const [first] = profiles;
      notify(
        profiles.length === 1
          ? `Tablero importado: «${first.name}» (${first.nodes} elementos, ${first.edges} flechas, ${first.images} imágenes).`
          : `Se importaron ${profiles.length} tableros.`,
      );
    } catch (error) {
      notify(
        error instanceof BackupError ? error.message : 'No se pudo importar el archivo.',
        'error',
      );
    } finally {
      setImporting(false);
    }
  }

  return (
    <>
      <Button
        onClick={() => input.current?.click()}
        disabled={importing}
        aria-busy={importing}
        title="Crear un tablero nuevo a partir de una copia de seguridad (ZIP)"
      >
        {importing ? 'Importando…' : 'Importar ZIP'}
      </Button>
      <input
        ref={input}
        type="file"
        accept=".zip,application/zip,application/x-zip-compressed"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ''; // permite elegir el mismo archivo otra vez
          if (file) void handleFile(file);
        }}
      />
    </>
  );
}
