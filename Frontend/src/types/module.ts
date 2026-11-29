export type ModuleId = 'dashboard' | 'salud' | 'alimentos' | 'seguridad' | 'comunicacion' | 'reportes';

export type ModuleDefinition = {
  id: ModuleId;
  title: string;
  description: string;
  icon: string;
  tint: string;
  focus: boolean;
};
