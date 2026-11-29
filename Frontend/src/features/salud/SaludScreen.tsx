import { ModulePage } from '../../components/ModulePage';

export function SaludScreen({ onBack }: { onBack: () => void }) {
  return <ModulePage title="Salud" description="Organiza las necesidades prioritarias de las personas de tu hogar." items={['Integrantes del hogar', 'Medicamentos importantes', 'Equipos médicos eléctricos', 'Orientación general']} onBack={onBack} />;
}
