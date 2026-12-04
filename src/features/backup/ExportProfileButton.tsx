import { Button } from '../../components/Button/Button';

type Props = {
  /** null = en reposo; 0–100 = generando el ZIP. */
  percent: number | null;
  onExport: () => void;
  className?: string;
};

/** Botón "Exportar" del perfil abierto, con indicador de progreso. */
export function ExportProfileButton({ percent, onExport, className }: Props) {
  return (
    <Button
      className={className}
      onClick={onExport}
      disabled={percent !== null}
      aria-busy={percent !== null}
      title="Descargar una copia de seguridad de este tablero (ZIP)"
    >
      {percent === null ? 'Exportar' : `Exportando… ${percent} %`}
    </Button>
  );
}
