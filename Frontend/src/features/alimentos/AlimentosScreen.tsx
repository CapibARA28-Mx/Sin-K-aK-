import { ModulePage } from '../../components/ModulePage';

export function AlimentosScreen({ onBack }: { onBack: () => void }) {
  return <ModulePage title="Alimentos" description="Espacio para recomendaciones sobre conservación y manejo de alimentos." items={['Recomendaciones', 'Alimentos del hogar']} onBack={onBack} />;
}
