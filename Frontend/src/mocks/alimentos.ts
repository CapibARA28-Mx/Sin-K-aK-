import type { StatusBadgeTone } from '../components/StatusBadge';

export type FoodPriority = 'alta' | 'media' | 'baja';
export type FoodStorage = 'Refrigerador' | 'Congelador';

export type FoodGuideSection = {
  id: string;
  step: number;
  title: string;
  summary: string;
  points: string[];
  source: string;
};

export type HouseholdFoodItem = {
  id: string;
  name: string;
  storage: FoodStorage;
  priority: FoodPriority;
  note: string;
  reviewed: boolean;
};

export const foodSafetyDisclaimer =
  'Esta información se basa en recomendaciones de fuentes confiables (USDA y FDA) con fines de orientación. No sustituye tu criterio ni determina automáticamente si un alimento es seguro para consumo.';

export const foodPriorityMeta: Record<
  FoodPriority,
  { label: string; badgeLabel: string; tone: StatusBadgeTone }
> = {
  alta: { label: 'Alta', badgeLabel: 'Prioridad alta', tone: 'high' },
  media: { label: 'Media', badgeLabel: 'Prioridad media', tone: 'medium' },
  baja: { label: 'Baja', badgeLabel: 'Prioridad baja', tone: 'low' }
};

export const foodGuideSections: FoodGuideSection[] = [
  {
    id: 'tiempos',
    step: 1,
    title: 'Tiempos sin refrigeración',
    summary: 'Referencias generales de conservación cuando las puertas permanecen cerradas.',
    points: [
      'Un refrigerador cerrado conserva el frío aproximadamente hasta 4 horas.',
      'Los alimentos perecederos (carnes, lácteos, huevos y platillos cocinados) requieren revisión prioritaria si pasan más de 2 horas a temperatura ambiente.',
      'Anota la hora exacta en que inició el apagón para estimar mejor el tiempo transcurrido.'
    ],
    source: 'Fuente: USDA Food Safety and Inspection Service / FDA'
  },
  {
    id: 'senales',
    step: 2,
    title: 'Señales de riesgo',
    summary: 'Aspectos clave para evaluar antes de decidir si conservar o desechar un alimento.',
    points: [
      'Nunca pruebes un alimento para verificar si sigue en buen estado; las bacterias pueden estar presentes sin cambiar el sabor.',
      'Desconfía si notas olores inusuales, textura viscosa, líquidos acumulados o empaques inflados.',
      'Ante la duda sobre perecederos que perdieron la cadena de frío, la recomendación general es desecharlos.'
    ],
    source: 'Fuente: FDA — Seguridad alimentaria ante cortes de energía'
  },
  {
    id: 'congelador',
    step: 3,
    title: 'Manejo del congelador',
    summary: 'Cómo aprovechar el frío retenido en el congelador durante una interrupción prolongada.',
    points: [
      'Un congelador lleno y cerrado puede mantener la temperatura cerca de 48 horas (alrededor de 24 horas si está a la mitad).',
      'Agrupa los alimentos dentro del congelador para que actúen como bloque térmico y pierdan frío más lento.',
      'Si al volver la luz un alimento aún conserva cristales de hielo o se siente frío como de refrigerador, suele ser candidato a revisarse para recongelar o cocinar pronto.'
    ],
    source: 'Fuente: USDA / CDC — Conservación en emergencias'
  }
];

export const initialHouseholdFoods: HouseholdFoodItem[] = [
  {
    id: 'food-1',
    name: 'Leche y yogur abiertos',
    storage: 'Refrigerador',
    priority: 'alta',
    note: 'Revisar primero si el apagón supera las 4 horas.',
    reviewed: false
  },
  {
    id: 'food-2',
    name: 'Pollo crudo marinado',
    storage: 'Refrigerador',
    priority: 'alta',
    note: 'Perecedero sensible a cambios de temperatura.',
    reviewed: false
  },
  {
    id: 'food-3',
    name: 'Salsa casera y guisado cocido',
    storage: 'Refrigerador',
    priority: 'media',
    note: 'Verificar olor y temperatura al restablecer la luz.',
    reviewed: false
  },
  {
    id: 'food-4',
    name: 'Verduras y carne congelada',
    storage: 'Congelador',
    priority: 'baja',
    note: 'Mantener la puerta cerrada para conservar el frío.',
    reviewed: false
  }
];
