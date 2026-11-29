import { ModulePage } from '../../components/ModulePage';

export function SeguridadScreen({ onBack }: { onBack: () => void }) {
  return <ModulePage title="Seguridad" description="Consulta medidas de prevención y prepara los recursos del hogar." items={['Prevención de riesgos', 'Iluminación segura', 'Lista de preparación', 'Recursos disponibles']} onBack={onBack} />;
}
