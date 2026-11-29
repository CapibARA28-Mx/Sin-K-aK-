import { ModulePage } from '../../components/ModulePage';

export function ReportesScreen({ onBack }: { onBack: () => void }) {
  return <ModulePage title="Reportes" description="Espacio para reunir datos de la interrupción y preparar un resumen." items={['Datos del apagón', 'Resumen para reportar']} onBack={onBack} />;
}
