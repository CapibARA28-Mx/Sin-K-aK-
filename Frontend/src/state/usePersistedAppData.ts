import { useEffect, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { HouseholdFoodItem } from '../mocks/alimentos';
import type { HomeStatusMode } from '../mocks/dashboard';
import type { OutageReportForm } from '../mocks/reportes';
import type { TrackedModuleId } from '../features/dashboard/components/ModuleRingsSection';
import {
  syncCfeReportToSupabase,
  syncHouseholdFoodsToSupabase,
  syncOutageStateToSupabase
} from '../services/supabaseSync';

const STORAGE_KEY = '@sinkak/app-data/v1';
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

const initialAppData: AppData = {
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

export function usePersistedAppData(): {
  data: AppData;
  setData: Dispatch<SetStateAction<AppData>>;
  loaded: boolean;
  loadError: boolean;
  retryLoad: () => void;
} {
  const [data, setData] = useState<AppData>(initialAppData);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then(raw => {
        if (!active) return;
        if (raw !== null) {
          const saved: unknown = JSON.parse(raw);
          if (!isAppData(saved)) throw new Error('Invalid saved app data');
          setData(saved);
        }
        setLoadError(false);
        setLoaded(true);
      })
      .catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, [loadAttempt]);

  useEffect(() => {
    if (!loaded) return;
    const serialized = JSON.stringify(data);
    const operation = saveQueue.current.then(() => AsyncStorage.setItem(STORAGE_KEY, serialized));
    saveQueue.current = operation.catch(() => {});
    operation.catch(() => Alert.alert('No se pudo guardar', 'Los cambios podrían perderse al cerrar la app.'));

    const syncTimer = setTimeout(() => {
      void syncOutageStateToSupabase(data.outageStartedAt, data.reviewedModules);
      void syncHouseholdFoodsToSupabase(data.foodItems);
      void syncCfeReportToSupabase(data.reportForm);
    }, 800);

    return () => clearTimeout(syncTimer);
  }, [data, loaded]);

  return {
    data,
    setData,
    loaded,
    loadError,
    retryLoad: () => setLoadAttempt(attempt => attempt + 1)
  };
}
