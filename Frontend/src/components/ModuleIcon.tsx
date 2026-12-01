import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { theme } from '../theme';
import type { ModuleId } from '../types/module';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

const moduleIconMap: Record<ModuleId, IoniconName> = {
  dashboard: 'grid-outline',
  asistente: 'sparkles-outline',
  cuenta: 'person-circle-outline',
  salud: 'medkit-outline',
  alimentos: 'restaurant-outline',
  seguridad: 'shield-checkmark-outline',
  comunicacion: 'chatbubbles-outline',
  reportes: 'flash-outline'
};

type Props = {
  moduleId: ModuleId;
  size?: number;
  color?: string;
};

export function ModuleIcon({
  moduleId,
  size = 22,
  color = theme.colors.navy
}: Props) {
  return <Ionicons name={moduleIconMap[moduleId]} size={size} color={color} />;
}
