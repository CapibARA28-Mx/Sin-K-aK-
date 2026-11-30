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

export type OutageReviewGuidance = {
  reviewAfterHours: number;
  reviewNow: boolean;
  label: string;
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
    tip: 'Mantener refrigerado; tras un apagón, revisa la temperatura. El olor no confirma que sea seguro.',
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
    tip: 'Tras un apagón, revisa la temperatura; el olor y la textura no confirman que sea seguro.',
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
    tip: 'Si perdió la cadena de frío, revisa la temperatura; no dependas solo del olor o la textura.',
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

export function getCurrentDaysInStorage(
  daysAtRegistration: number,
  recordedAt: string | undefined,
  now: Date = new Date()
): number {
  const initialDays = Math.max(0, Math.floor(daysAtRegistration));
  if (!recordedAt) return initialDays;
  const recordedDate = new Date(recordedAt);
  if (Number.isNaN(recordedDate.getTime())) return initialDays;
  const calendarDay = (date: Date) =>
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const daysPassed = Math.floor(
    (calendarDay(now) - calendarDay(recordedDate)) / (24 * 60 * 60 * 1000)
  );
  return initialDays + Math.max(0, daysPassed);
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

export function getOutageReviewGuidance(
  storage: FoodStorage,
  outageElapsedSeconds: number
): OutageReviewGuidance {
  // Referencia para aparatos cerrados: refrigerador 4 h; congelador medio lleno 24 h.
  // Es un momento para revisar, no una garantía de inocuidad del alimento.
  const reviewAfterHours = storage === 'Congelador' ? 24 : 4;
  const elapsedHours = Math.max(0, outageElapsedSeconds) / 3600;
  const reviewNow = elapsedHours >= reviewAfterHours;
  return {
    reviewAfterHours,
    reviewNow,
    label: reviewNow
      ? 'Revisa la temperatura ahora'
      : `Revisa al llegar a ${reviewAfterHours} h sin luz`
  };
}
