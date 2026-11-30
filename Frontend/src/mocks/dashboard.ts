import type { StatusBadgeTone } from '../components/StatusBadge';
export type HomeStatusMode = 'preparacion' | 'apagon';

export type DashboardStatusConfig = {
  badgeLabel: string;
  badgeTone: StatusBadgeTone;
  toggleLabel: string;
  eyebrow: string;
  title: string;
  description: string;
};

export const dashboardStatusMap: Record<HomeStatusMode, DashboardStatusConfig> = {
  preparacion: {
    badgeLabel: 'Preparación activa',
    badgeTone: 'active',
    toggleLabel: 'Activar modo apagón',
    eyebrow: 'CENTRO DE PREPARACIÓN',
    title: 'Hola, ¿cómo podemos ayudarte?',
    description:
      'Organiza lo esencial de tu hogar antes o durante una interrupción eléctrica con pasos claros y confiables.'
  },
  apagon: {
    badgeLabel: 'Apagón en curso',
    badgeTone: 'high',
    toggleLabel: 'Finalizar modo apagón',
    eyebrow: 'RESPUESTA INMEDIATA',
    title: 'Mantén la calma, actúa paso a paso',
    description:
      'El cronómetro está registrando el tiempo sin red para que puedas usarlo directo en tu reporte a CFE.'
  }
};
