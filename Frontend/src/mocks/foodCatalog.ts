import type { FoodPriority, FoodStorage } from './alimentos';

export type FoodCatalogItem = {
  id: string;
  name: string;
  category: string;
  refrigeratorDays: number;
  freezerDays: number;
  defaultPriority: FoodPriority;
  tip: string;
  imageUrl: string;
};

export type ShelfLifeCalculation = {
  totalDays: number;
  elapsedDays: number;
  remainingDays: number;
  percentRemaining: number;
  estimatedExpiryDate: string;
  remainingLabel: string;
  tone: 'high' | 'medium' | 'low';
};

export type OutageShelfLifeCalculation = {
  maxOutageHours: number;
  remainingMinutes: number;
  percentRemaining: number;
  remainingLabel: string;
  preOutageNote: string;
  tone: 'high' | 'medium' | 'low';
};

// Referencias de durabilidad basadas en USDA FoodKeeper (FSIS).
export const usdaFoodCatalog: FoodCatalogItem[] = [
  {
    id: 'cat-leche',
    name: 'Leche entera o deslactosada',
    category: 'Lácteos',
    refrigeratorDays: 14,
    freezerDays: 90,
    defaultPriority: 'alta',
    tip: 'Revisar primero si el apagón supera 4 horas.',
    imageUrl: 'https://www.themealdb.com/images/ingredients/Milk-Small.png'
  },
  {
    id: 'cat-yogur',
    name: 'Yogur natural o griego',
    category: 'Lácteos',
    refrigeratorDays: 21,
    freezerDays: 60,
    defaultPriority: 'alta',
    tip: 'Mantener refrigerado; desechar si presenta olor ácido anormal o separación excesiva.',
    imageUrl: 'https://www.themealdb.com/images/ingredients/Yogurt-Small.png'
  },
  {
    id: 'cat-queso',
    name: 'Queso fresco, panela u Oaxaca',
    category: 'Lácteos',
    refrigeratorDays: 14,
    freezerDays: 60,
    defaultPriority: 'alta',
    tip: 'Los quesos blandos pierden cadena de frío más rápido que los maduros.',
    imageUrl: 'https://www.themealdb.com/images/ingredients/Cheese-Small.png'
  },
  {
    id: 'cat-pollo',
    name: 'Pollo crudo',
    category: 'Carnes',
    refrigeratorDays: 3,
    freezerDays: 270,
    defaultPriority: 'alta',
    tip: 'Muy sensible a cambios de temperatura; prioridad máxima en apagón.',
    imageUrl: 'https://www.themealdb.com/images/ingredients/Chicken-Small.png'
  },
  {
    id: 'cat-res',
    name: 'Carne de res / bistec crudo',
    category: 'Carnes',
    refrigeratorDays: 5,
    freezerDays: 180,
    defaultPriority: 'alta',
    tip: 'Revisar olor y textura si pasó más de 4 horas sin refrigeración.',
    imageUrl: 'https://www.themealdb.com/images/ingredients/Beef-Small.png'
  },
  {
    id: 'cat-pescado',
    name: 'Pescado o marisco fresco',
    category: 'Carnes',
    refrigeratorDays: 2,
    freezerDays: 120,
    defaultPriority: 'alta',
    tip: 'Altamente perecedero; consumir o congelar pronto.',
    imageUrl: 'https://www.themealdb.com/images/ingredients/Salmon-Small.png'
  },
  {
    id: 'cat-jamon',
    name: 'Jamón o embutidos',
    category: 'Embutidos',
    refrigeratorDays: 14,
    freezerDays: 60,
    defaultPriority: 'alta',
    tip: 'Desechar si se siente viscoso o cambia de olor.',
    imageUrl: 'https://www.themealdb.com/images/ingredients/Ham-Small.png'
  },
  {
    id: 'cat-huevo',
    name: 'Huevos frescos con cáscara',
    category: 'Básicos',
    refrigeratorDays: 30,
    freezerDays: 0,
    defaultPriority: 'media',
    tip: 'No congelar con cáscara; conservar en zona interior del refrigerador.',
    imageUrl: 'https://www.themealdb.com/images/ingredients/Egg-Small.png'
  },
  {
    id: 'cat-guisado',
    name: 'Comida preparada / guisado cocido',
    category: 'Preparados',
    refrigeratorDays: 5,
    freezerDays: 90,
    defaultPriority: 'alta',
    tip: 'Los platillos cocinados requieren revisión prioritaria tras un apagón.',
    imageUrl: 'https://www.themealdb.com/images/ingredients/Chicken%20Stock-Small.png'
  },
  {
    id: 'cat-mantequilla',
    name: 'Mantequilla',
    category: 'Lácteos',
    refrigeratorDays: 60,
    freezerDays: 180,
    defaultPriority: 'baja',
    tip: 'Resiste mejor variaciones breves de temperatura que la leche o queso fresco.',
    imageUrl: 'https://www.themealdb.com/images/ingredients/Butter-Small.png'
  },
  {
    id: 'cat-verduras',
    name: 'Verduras frescas (lechuga, jitomate, zanahoria)',
    category: 'Frutas y verduras',
    refrigeratorDays: 14,
    freezerDays: 180,
    defaultPriority: 'baja',
    tip: 'Las verduras enteras toleran mejor los apagones que las ya cortadas.',
    imageUrl: 'https://www.themealdb.com/images/ingredients/Tomatoes-Small.png'
  },
  {
    id: 'cat-fruta',
    name: 'Fruta picada o madura',
    category: 'Frutas y verduras',
    refrigeratorDays: 7,
    freezerDays: 180,
    defaultPriority: 'media',
    tip: 'La fruta ya cortada requiere refrigeración constante.',
    imageUrl: 'https://www.themealdb.com/images/ingredients/Strawberries-Small.png'
  }
];

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatShortDate(date: Date): string {
  return `${padTwo(date.getDate())}/${padTwo(date.getMonth() + 1)}/${date.getFullYear()}`;
}

export function parseDDMMYYYY(input: string): Date | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(input.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

export function getSuggestedShelfLifeDays(
  item: FoodCatalogItem,
  storage: FoodStorage
): number {
  if (storage === 'Congelador') {
    return item.freezerDays > 0 ? item.freezerDays : item.refrigeratorDays;
  }
  return item.refrigeratorDays;
}

export function calculateShelfLifeStats(
  shelfLifeDays: number,
  daysElapsed: number
): ShelfLifeCalculation {
  const safeTotal = Math.max(1, Math.round(shelfLifeDays));
  const safeElapsed = Math.max(0, Math.round(daysElapsed));
  const remainingDays = safeTotal - safeElapsed;
  const percentRemaining = Math.max(
    0,
    Math.min(100, Math.round((remainingDays / safeTotal) * 100))
  );

  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + remainingDays);

  let remainingLabel = `${remainingDays} días restantes`;
  if (remainingDays < 0) {
    remainingLabel = `Revisar · +${Math.abs(remainingDays)} d`;
  } else if (remainingDays === 0) {
    remainingLabel = 'Revisar hoy';
  } else if (remainingDays === 1) {
    remainingLabel = '1 día restante';
  }

  const tone: 'high' | 'medium' | 'low' =
    percentRemaining <= 25 ? 'high' : percentRemaining <= 55 ? 'medium' : 'low';

  return {
    totalDays: safeTotal,
    elapsedDays: safeElapsed,
    remainingDays,
    percentRemaining,
    estimatedExpiryDate: formatShortDate(expiryDate),
    remainingLabel,
    tone
  };
}

export function getOutageSafeHours(
  storage: FoodStorage,
  priority: FoodPriority
): number {
  if (storage === 'Congelador') return 24;
  if (priority === 'alta') return 4;
  if (priority === 'media') return 6;
  return 8;
}

export function calculateOutageShelfLifeStats(
  shelfLifeDays: number,
  daysInStorage: number,
  storage: FoodStorage,
  priority: FoodPriority,
  outageElapsedSeconds: number
): OutageShelfLifeCalculation {
  const normalStats = calculateShelfLifeStats(shelfLifeDays, daysInStorage);
  const baseHours = getOutageSafeHours(storage, priority);

  // Si antes del apagón el alimento ya estaba por caducar, reducimos el margen guía de revisión.
  const freshnessFactor =
    normalStats.remainingDays <= 0
      ? 0.5
      : normalStats.percentRemaining <= 25
        ? 0.75
        : 1;

  const maxOutageHours = Math.max(1, Math.round(baseHours * freshnessFactor));
  const maxMinutes = maxOutageHours * 60;
  const elapsedMinutes = Math.floor(Math.max(0, outageElapsedSeconds) / 60);
  const remainingMinutes = maxMinutes - elapsedMinutes;
  const percentRemaining = Math.max(
    0,
    Math.min(100, Math.round((remainingMinutes / maxMinutes) * 100))
  );

  let remainingLabel = 'Revisar ahora';
  if (remainingMinutes > 0) {
    const hrs = Math.floor(remainingMinutes / 60);
    const mins = remainingMinutes % 60;
    remainingLabel =
      hrs > 0 ? `${hrs} h ${mins} min sin luz` : `${mins} min sin luz`;
  }

  const tone: 'high' | 'medium' | 'low' =
    percentRemaining <= 25 ? 'high' : percentRemaining <= 55 ? 'medium' : 'low';

  const preOutageNote =
    normalStats.remainingDays <= 0
      ? 'Ya requería revisión antes del apagón'
      : `Antes del apagón: ${normalStats.remainingLabel}`;

  return {
    maxOutageHours,
    remainingMinutes,
    percentRemaining,
    remainingLabel,
    preOutageNote,
    tone
  };
}
