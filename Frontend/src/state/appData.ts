import type { HouseholdFoodItem } from '../mocks/alimentos';
import type { HomeStatusMode } from '../mocks/dashboard';
import type { OutageReportForm } from '../mocks/reportes';
import type { TrackedModuleId } from '../features/dashboard/components/ModuleRingsSection';

const trackedModules: TrackedModuleId[] = ['salud', 'alimentos', 'seguridad', 'comunicacion', 'reportes'];
const reportFields: (keyof OutageReportForm)[] = [
  'numeroServicio', 'titular', 'ubicacion', 'referenciaVisual', 'telefonoContacto',
  'fecha', 'horaInicio', 'duracionEstimada', 'descripcionFalla', 'observaciones'
];

export type AppData = {
  mode: HomeStatusMode;
  outageStartedAt: string | null;
  reviewedModules: Record<TrackedModuleId, boolean>;
  foodItems: HouseholdFoodItem[];
  reportForm: OutageReportForm | null;
};

export const initialReviewedModules: Record<TrackedModuleId, boolean> = {
  salud: false,
  alimentos: false,
  seguridad: false,
  comunicacion: false,
  reportes: false
};

export const initialAppData: AppData = {
  mode: 'preparacion',
  outageStartedAt: null,
  reviewedModules: initialReviewedModules,
  foodItems: [],
  reportForm: null
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isFoodItem(value: unknown): value is HouseholdFoodItem {
  if (!isRecord(value)) return false;
  return typeof value.id === 'string' && typeof value.name === 'string' &&
    (value.storage === 'Refrigerador' || value.storage === 'Congelador') &&
    (value.priority === 'alta' || value.priority === 'media' || value.priority === 'baja') &&
    typeof value.note === 'string' && typeof value.reviewed === 'boolean' &&
    typeof value.shelfLifeDays === 'number' && Number.isFinite(value.shelfLifeDays) &&
    typeof value.daysInStorage === 'number' && Number.isFinite(value.daysInStorage) &&
    (value.imageUrl === undefined || typeof value.imageUrl === 'string') &&
    (value.purchaseDate === undefined || typeof value.purchaseDate === 'string') &&
    (value.recordedAt === undefined || typeof value.recordedAt === 'string');
}

function isAppData(value: unknown): value is AppData {
  if (!isRecord(value) || !isRecord(value.reviewedModules)) return false;
  const validStart = value.outageStartedAt === null ||
    (typeof value.outageStartedAt === 'string' &&
      !Number.isNaN(new Date(value.outageStartedAt).getTime()));
  return (value.mode === 'preparacion' || value.mode === 'apagon') &&
    validStart && (value.mode === 'apagon' ? value.outageStartedAt !== null : value.outageStartedAt === null) &&
    trackedModules.every(id => typeof (value.reviewedModules as Record<string, unknown>)[id] === 'boolean') &&
    Array.isArray(value.foodItems) && value.foodItems.every(isFoodItem) &&
    (value.reportForm === null ||
      (isRecord(value.reportForm) && reportFields.every(field => typeof (value.reportForm as Record<string, unknown>)[field] === 'string')));
}

export function parseStoredAppData(raw: string | null): AppData {
  if (raw === null) return initialAppData;
  const saved: unknown = JSON.parse(raw);
  if (!isAppData(saved)) throw new Error('Invalid saved app data');
  return saved;
}
