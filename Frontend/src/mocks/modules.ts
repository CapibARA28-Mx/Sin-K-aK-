import { colors } from '../theme';
import type { ModuleDefinition } from '../types/module';

export const modules: ModuleDefinition[] = [
  { id: 'salud', title: 'Salud', description: 'Necesidades prioritarias, medicamentos y equipos médicos del hogar.', icon: '♡', tint: colors.health, focus: true },
  { id: 'alimentos', title: 'Alimentos', description: 'Orientación para conservar y manejar alimentos durante un apagón.', icon: '◫', tint: colors.food, focus: false },
  { id: 'seguridad', title: 'Seguridad', description: 'Prevención de riesgos y preparación del hogar.', icon: '◇', tint: colors.safety, focus: true },
  { id: 'comunicacion', title: 'Comunicación', description: 'Contactos prioritarios y mensajes para personas de confianza.', icon: '✉', tint: colors.communication, focus: true },
  { id: 'reportes', title: 'Reportes', description: 'Datos del apagón para preparar un reporte del servicio.', icon: '▤', tint: colors.reports, focus: false }
];
