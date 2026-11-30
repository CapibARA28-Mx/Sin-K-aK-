import { useEffect, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  syncCfeReportToSupabase,
  syncHouseholdFoodsToSupabase,
  syncOutageStateToSupabase
} from '../services/supabaseSync';
import { initialAppData, parseStoredAppData, type AppData } from './appData';

const STORAGE_KEY = '@sinkak/app-data/v1';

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
        setData(parseStoredAppData(raw));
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
