import { useEffect, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { Alert, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import { readAppData, writeAppChange, type AppChange } from '../services/appDataSync';
import { ensureHome } from '../services/moduleSync';
import { initialAppData, parseStoredAppData, type AppData } from './appData';
import { changesBetween } from './appDataSyncLogic';

const storageKey = (userId: string) => `@sinkak/app-data/v2/${userId}`;
const pendingKey = (userId: string) => `@sinkak/app-data/pending/${userId}`;
const migratedKey = (userId: string) => `@sinkak/app-data/sync-ready/${userId}`;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function usePersistedAppData(userId: string): {
  data: AppData;
  setData: Dispatch<SetStateAction<AppData>>;
  loaded: boolean;
  loadError: boolean;
  syncError: boolean;
  syncNow: () => Promise<void>;
  retryLoad: () => void;
  importPreviousData: () => Promise<boolean>;
} {
  const [data, setVisibleData] = useState<AppData>(initialAppData);
  const dataRef = useRef<AppData>(initialAppData);
  const pendingRef = useRef<AppChange[]>([]);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const syncBusy = useRef(false);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const needsMigration = useRef(false);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  function persist() {
    const snapshot = JSON.stringify(dataRef.current);
    const pending = JSON.stringify(pendingRef.current);
    const operation = saveQueue.current.then(() => AsyncStorage.multiSet([
      [storageKey(userId), snapshot], [pendingKey(userId), pending]
    ]));
    saveQueue.current = operation.catch(() => {});
    return operation;
  }

  function show(next: AppData) {
    dataRef.current = next;
    setVisibleData(next);
  }

  function enqueue(changes: AppChange[]) {
    if (!changes.length) return;
    const keys = new Set(changes.map(change => `${change.kind}/${change.id}`));
    pendingRef.current = pendingRef.current.filter(change => !keys.has(`${change.kind}/${change.id}`)).concat(changes);
  }

  function scheduleSync() {
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => { void syncNow(); }, 900);
  }

  const setData: Dispatch<SetStateAction<AppData>> = action => {
    if (!loaded) return;
    const before = dataRef.current;
    const next = typeof action === 'function' ? action(before) : action;
    const changes = changesBetween(before, next);
    if (!changes.length) return;
    show(next);
    enqueue(changes);
    void persist().then(scheduleSync).catch(() => {
      setSyncError(true);
      Alert.alert('No se pudo guardar', 'Los cambios podrían perderse al cerrar la app.');
    });
  };

  async function syncNow() {
    if (!loaded || syncBusy.current) return;
    syncBusy.current = true;
    let succeeded = false;
    try {
      await saveQueue.current;
      const { id: homeId } = await ensureHome(userId);
      if (needsMigration.current) {
        const remote = await readAppData(homeId);
        const local = dataRef.current;
        const hasReportChanges = pendingRef.current.some(change => change.kind === 'report');
        const hasDashboardChanges = pendingRef.current.some(change => change.kind === 'dashboard');
        const foodChanges = pendingRef.current.filter(change => change.kind === 'food');
        const foodItems = remote.data.foodItems.filter(item =>
          !foodChanges.some(change => change.id === item.id));
        const missingFoods: AppChange[] = [];
        for (const item of local.foodItems) {
          const pending = foodChanges.find(change => change.id === item.id);
          if (pending?.action === 'delete') continue;
          if (pending?.action === 'upsert') {
            foodItems.push(item);
            continue;
          }
          const alreadyRemote = foodItems.some(remoteItem => remoteItem.id === item.id ||
            (item.recordedAt && remoteItem.recordedAt === item.recordedAt &&
              remoteItem.name === item.name && remoteItem.storage === item.storage));
          if (!alreadyRemote) {
            foodItems.push(item);
            missingFoods.push({ kind: 'food', id: item.id, action: 'upsert' });
          }
        }
        enqueue(missingFoods);
        const reportForm = hasReportChanges ? local.reportForm : remote.data.reportForm ?? local.reportForm;
        if (!hasReportChanges && !remote.data.reportForm && local.reportForm) {
          enqueue([{ kind: 'report', id: 'draft', action: 'upsert' }]);
        }
        const dashboard = hasDashboardChanges || !remote.hasDashboard
          ? { mode: local.mode, outageStartedAt: local.outageStartedAt, reviewedModules: local.reviewedModules }
          : { mode: remote.data.mode, outageStartedAt: remote.data.outageStartedAt, reviewedModules: remote.data.reviewedModules };
        if (!hasDashboardChanges && !remote.hasDashboard &&
            JSON.stringify(dashboard) !== JSON.stringify({ mode: initialAppData.mode, outageStartedAt: initialAppData.outageStartedAt, reviewedModules: initialAppData.reviewedModules })) {
          enqueue([{ kind: 'dashboard', id: 'dashboard', action: 'upsert' }]);
        }
        show({ ...local, ...dashboard, foodItems, reportForm });
        await persist();
        await AsyncStorage.setItem(migratedKey(userId), '1');
        needsMigration.current = false;
      }
      while (pendingRef.current.length) {
        const change = pendingRef.current[0];
        await writeAppChange(homeId, change, dataRef.current);
        pendingRef.current = pendingRef.current.filter(item => item !== change);
        await persist();
      }
      const remote = await readAppData(homeId);
      if (!pendingRef.current.length) {
        show(remote.data);
        await persist();
      }
      setSyncError(false);
      succeeded = true;
    } catch {
      setSyncError(true);
    } finally {
      syncBusy.current = false;
      if (succeeded && pendingRef.current.length) scheduleSync();
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem(storageKey(userId)),
      AsyncStorage.getItem(pendingKey(userId)),
      AsyncStorage.getItem(migratedKey(userId))
    ]).then(([raw, pendingRaw, migrated]) => {
      if (!active) return;
      const saved: unknown = pendingRaw ? JSON.parse(pendingRaw) : [];
      pendingRef.current = Array.isArray(saved) ? saved.filter(item => item &&
        ['food', 'report', 'dashboard'].includes(item.kind) && typeof item.id === 'string' &&
        ['upsert', 'delete'].includes(item.action)) : [];
      needsMigration.current = migrated !== '1';
      const local = parseStoredAppData(raw);
      const replacedIds = new Map<string, string>();
      const foodItems = local.foodItems.map(item => {
        if (uuidPattern.test(item.id)) return item;
        const nextId = randomUUID();
        replacedIds.set(item.id, nextId);
        return { ...item, id: nextId };
      });
      if (replacedIds.size) {
        pendingRef.current = pendingRef.current.filter(item =>
          !(item.kind === 'food' && item.action === 'delete' && !uuidPattern.test(item.id)))
          .map(item =>
          item.kind === 'food' && replacedIds.has(item.id)
            ? { ...item, id: replacedIds.get(item.id)! } : item);
      }
      show({ ...local, foodItems });
      if (replacedIds.size) void persist().catch(() => setSyncError(true));
      setLoadError(false);
      setLoaded(true);
    }).catch(() => { if (active) setLoadError(true); });
    return () => { active = false; if (syncTimer.current) clearTimeout(syncTimer.current); };
  }, [loadAttempt, userId]);

  useEffect(() => {
    if (!loaded) return;
    void syncNow();
    const interval = setInterval(() => { void syncNow(); }, 30000);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void syncNow();
    });
    return () => { clearInterval(interval); subscription.remove(); };
  }, [loaded, userId]);

  return {
    data, setData, loaded, loadError, syncError, syncNow,
    retryLoad: () => setLoadAttempt(attempt => attempt + 1),
    importPreviousData: async () => {
      try {
        const raw = await AsyncStorage.getItem('@sinkak/app-data/v1');
        if (raw !== null) {
          const previous = parseStoredAppData(raw);
          setData({ ...previous, foodItems: previous.foodItems.map(item => ({ ...item, id: randomUUID() })) });
        }
        return true;
      } catch { return false; }
    }
  };
}
