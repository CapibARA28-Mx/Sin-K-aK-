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

const storageKey = (userId: string) => `@sinkak/app-data/v2/${userId}`;

export function usePersistedAppData(userId: string): {
  data: AppData;
  setData: Dispatch<SetStateAction<AppData>>;
  loaded: boolean;
  loadError: boolean;
  retryLoad: () => void;
  importPreviousData: () => Promise<boolean>;
} {
  const [data, setData] = useState<AppData>(initialAppData);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey(userId))
      .then(raw => {
        if (!active) return;
        setData(parseStoredAppData(raw));
        setLoadError(false);
        setLoaded(true);
      })
      .catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, [loadAttempt, userId]);

  useEffect(() => {
    if (!loaded) return;
    const serialized = JSON.stringify(data);
    const operation = saveQueue.current.then(() => AsyncStorage.setItem(storageKey(userId), serialized));
    saveQueue.current = operation.catch(() => {});
    operation.catch(() => Alert.alert('No se pudo guardar', 'Los cambios podrían perderse al cerrar la app.'));
  }, [data, loaded, userId]);

  return {
    data,
    setData,
    loaded,
    loadError,
    retryLoad: () => setLoadAttempt(attempt => attempt + 1),
    importPreviousData: async () => {
      try {
        const raw = await AsyncStorage.getItem('@sinkak/app-data/v1');
        if (raw !== null) setData(parseStoredAppData(raw));
        return true;
      } catch { return false; }
    }
  };
}
