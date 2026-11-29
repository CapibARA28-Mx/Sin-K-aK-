import { ModulePage } from '../../components/ModulePage';

export function ComunicacionScreen({ onBack }: { onBack: () => void }) {
  return <ModulePage title="Comunicación" description="Mantén a la mano contactos y prepara mensajes para personas de confianza." items={['Contactos prioritarios', 'Preparar un mensaje', 'Plan de comunicación']} onBack={onBack} />;
}
