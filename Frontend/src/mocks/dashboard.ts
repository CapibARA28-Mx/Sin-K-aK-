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

export type ModuleRingStatus = {
  progress: number;
  statusLabel: string;
  urgent: boolean;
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
    toggleLabel: 'Finalizar modo apagón',
    eyebrow: 'RESPUESTA INMEDIATA',
    title: 'Mantén la calma, actúa paso a paso',
    description:
      'El cronómetro está registrando el tiempo sin red para que puedas usarlo directo en tu reporte a CFE.',
    actionLabel: 'Preparar reporte CFE →',
    actionTarget: 'reportes',
    highlightsTitle: 'Acciones inmediatas',
    highlights: [
      'Evita abrir refrigerador y congelador',
      'Usa el tiempo del cronómetro en Reportes CFE',
      'Comunica tu estado a contactos prioritarios'
    ]
  }
};

export const moduleProgressByMode: Record<
  HomeStatusMode,
  Record<Exclude<ModuleId, 'dashboard' | 'asistente'>, ModuleRingStatus>
> = {
  preparacion: {
    salud: { progress: 60, statusLabel: 'Por configurar', urgent: false },
    alimentos: { progress: 75, statusLabel: 'Revisar guía', urgent: false },
    seguridad: { progress: 100, statusLabel: 'Listo ✓', urgent: false },
    comunicacion: { progress: 40, statusLabel: 'Faltan datos', urgent: true },
    reportes: { progress: 100, statusLabel: 'Listo ✓', urgent: false }
  },
  apagon: {
    salud: { progress: 60, statusLabel: 'Verificar', urgent: false },
    alimentos: { progress: 35, statusLabel: 'Pendiente', urgent: true },
    seguridad: { progress: 90, statusLabel: 'Activo', urgent: false },
    comunicacion: { progress: 50, statusLabel: 'Avisar hogar', urgent: true },
    reportes: { progress: 25, statusLabel: 'Reportar CFE', urgent: true }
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
