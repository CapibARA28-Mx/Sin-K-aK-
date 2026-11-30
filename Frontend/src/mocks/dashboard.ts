import type { StatusBadgeTone } from '../components/StatusBadge';
import type { ModuleId } from '../types/module';

export type HomeStatusMode = 'preparacion' | 'apagon';

export type DashboardStatusConfig = {
  badgeLabel: string;
  badgeTone: StatusBadgeTone;
  toggleLabel: string;
  eyebrow: string;
  title: string;
  description: string;
  actionLabel: string;
  actionTarget: ModuleId;
  highlightsTitle: string;
  highlights: string[];
};

export type QuickActionItem = {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  tone: StatusBadgeTone;
  target: ModuleId;
};

export const dashboardStatusMap: Record<HomeStatusMode, DashboardStatusConfig> = {
  preparacion: {
    badgeLabel: 'Preparación activa',
    badgeTone: 'active',
    toggleLabel: 'Activar modo apagón',
    eyebrow: 'CENTRO DE PREPARACIÓN',
    title: 'Hola, ¿cómo podemos ayudarte?',
    description:
      'Organiza lo esencial de tu hogar antes o durante una interrupción eléctrica con pasos claros y confiables.',
    actionLabel: 'Proteger alimentos →',
    actionTarget: 'alimentos',
    highlightsTitle: 'Prioridades recomendadas',
    highlights: [
      'Revisa tus alimentos refrigerados',
      'Ten listos tus datos para reportar a CFE',
      'Verifica medicamentos y contactos clave'
    ]
  },
  apagon: {
    badgeLabel: 'Apagón en curso',
    badgeTone: 'high',
    toggleLabel: 'Volver a preparación',
    eyebrow: 'RESPUESTA INMEDIATA',
    title: 'Mantén la calma, actúa paso a paso',
    description:
      'Prioriza registrar la hora de inicio del apagón, mantener el refrigerador cerrado y preparar tu reporte a CFE.',
    actionLabel: 'Preparar reporte CFE →',
    actionTarget: 'reportes',
    highlightsTitle: 'Acciones inmediatas',
    highlights: [
      'Anota la hora exacta en que se fue la luz',
      'Evita abrir refrigerador y congelador',
      'Comunica tu estado a contactos prioritarios'
    ]
  }
};

export const dashboardQuickActions: QuickActionItem[] = [
  {
    id: 'qa-alimentos',
    title: 'Revisar alimentos',
    subtitle: 'Consulta tiempos sin refrigeración y prioridades.',
    badge: 'Alimentos',
    tone: 'medium',
    target: 'alimentos'
  },
  {
    id: 'qa-reportes',
    title: 'Reportar falla a CFE',
    subtitle: 'Reúne ubicación, hora y genera tu resumen.',
    badge: 'Reportes',
    tone: 'info',
    target: 'reportes'
  }
];
