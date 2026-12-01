import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { randomUUID } from 'expo-crypto';
import { ensureHome, readModules, writeChange } from '../services/moduleSync';
import type { ModuleSnapshot, PendingChange } from '../services/moduleSync';

export type Contact = { id: string; name: string; phone: string; relationship: string };
export type HealthProfile = {
  id: string; name: string; priority: string; medications: string; equipment: string;
  plan: string; supportContact: string; supportPhone: string;
  equipmentReady: boolean; medicationPlanReady: boolean;
};
export type SafetyItem = { id: string; label: string; location: string; ready: boolean };

const initialSafetyItems: SafetyItem[] = [
  { id: 'linterna', label: 'Linterna y pilas', location: '', ready: false },
  { id: 'agua', label: 'Agua y alimentos', location: '', ready: false },
  { id: 'contactos', label: 'Contactos importantes', location: '', ready: false },
  { id: 'salud', label: 'Plan de salud del hogar', location: '', ready: false },
  { id: 'encuentro', label: 'Punto de encuentro', location: '', ready: false }
];
const defaultMessage = 'Hola, hubo un apagón en mi zona. Estoy bien. Te avisaré cuando tenga más información.';
const initialSnapshot: ModuleSnapshot = {
  contacts: [], healthProfiles: [], safetyItems: initialSafetyItems,
  messageDraft: defaultMessage, meetingPlace: ''
};

type SyncedData = ModuleSnapshot & {
  setContacts: Dispatch<SetStateAction<Contact[]>>;
  contactsLoaded: boolean;
  setMessageDraft: Dispatch<SetStateAction<string>>;
  setMeetingPlace: Dispatch<SetStateAction<string>>;
  healthLoaded: boolean;
  healthError: boolean;
  retryHealthProfiles: () => void;
  saveHealthProfile: (profile: HealthProfile) => Promise<boolean>;
  removeHealthProfile: (id: string) => Promise<boolean>;
  safetyLoaded: boolean;
  safetyError: boolean;
  setSafetyItems: Dispatch<SetStateAction<SafetyItem[]>>;
  syncError: boolean;
  syncNow: () => Promise<void>;
  legacyAvailable: boolean;
  importLegacy: () => Promise<boolean>;
};

const Context = createContext<SyncedData | null>(null);
const localKey = (userId: string) => `@sinkak/sync/${userId}/snapshot`;
const pendingKey = (userId: string) => `@sinkak/sync/${userId}/pending`;
const healthIndexKey = (userId: string) => `@sinkak/sync/${userId}/health-index`;
const healthKey = (userId: string, id: string) => `sinkak.health.v2.${userId}.${id}`;
const importedKey = (userId: string) => `@sinkak/sync/${userId}/legacy-imported`;

function validContact(item: unknown): item is Contact {
  if (!item || typeof item !== 'object') return false;
  const value = item as Record<string, unknown>;
  return ['id', 'name', 'phone', 'relationship'].every(key => typeof value[key] === 'string');
}

function validSafety(item: unknown): item is SafetyItem {
  if (!item || typeof item !== 'object') return false;
  const value = item as Record<string, unknown>;
  return ['id', 'label', 'location'].every(key => typeof value[key] === 'string') && typeof value.ready === 'boolean';
}

function validHealth(item: unknown): item is HealthProfile {
  if (!item || typeof item !== 'object') return false;
  const value = item as Record<string, unknown>;
  return ['id', 'name', 'priority', 'medications', 'equipment', 'plan', 'supportContact', 'supportPhone']
    .every(key => typeof value[key] === 'string') &&
    typeof value.equipmentReady === 'boolean' && typeof value.medicationPlanReady === 'boolean';
}

async function loadHealth(userId: string): Promise<HealthProfile[]> {
  const raw = await AsyncStorage.getItem(healthIndexKey(userId));
  const ids: unknown = raw ? JSON.parse(raw) : [];
  if (!Array.isArray(ids) || !ids.every(id => typeof id === 'string')) throw new Error('Invalid health index');
  const records = await Promise.all(ids.map(id => SecureStore.getItemAsync(healthKey(userId, id))));
  return records.map((record, index) => {
    const item: unknown = record ? JSON.parse(record) : null;
    if (!validHealth(item) || item.id !== ids[index]) throw new Error('Invalid health record');
    return item;
  });
}

async function saveHealth(userId: string, next: HealthProfile[], previous: HealthProfile[]): Promise<void> {
  await Promise.all(next.map(item => SecureStore.setItemAsync(healthKey(userId, item.id), JSON.stringify(item))));
  await AsyncStorage.setItem(healthIndexKey(userId), JSON.stringify(next.map(item => item.id)));
  await Promise.all(previous.filter(item => !next.some(entry => entry.id === item.id))
    .map(item => SecureStore.deleteItemAsync(healthKey(userId, item.id))));
}

function changesFor<T extends { id: string }>(kind: PendingChange['kind'], before: T[], after: T[]): PendingChange[] {
  const changes: PendingChange[] = [];
  for (const item of after) {
    if (JSON.stringify(before.find(old => old.id === item.id)) !== JSON.stringify(item)) {
      changes.push({ kind, id: item.id, action: 'upsert' });
    }
  }
  for (const item of before) {
    if (!after.some(next => next.id === item.id)) changes.push({ kind, id: item.id, action: 'delete' });
  }
  return changes;
}

export function PrototypeProvider({ children, userId }: { children: ReactNode; userId: string }) {
  const [snapshot, setSnapshot] = useState<ModuleSnapshot>(initialSnapshot);
  const snapshotRef = useRef(snapshot);
  const pendingRef = useRef<PendingChange[]>([]);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const syncBusy = useRef(false);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [healthError, setHealthError] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const [legacyAvailable, setLegacyAvailable] = useState(false);

  function persist(next: ModuleSnapshot, previous: ModuleSnapshot) {
    const operation = saveQueue.current.then(async () => {
      await AsyncStorage.setItem(localKey(userId), JSON.stringify({
        contacts: next.contacts, safetyItems: next.safetyItems,
        messageDraft: next.messageDraft, meetingPlace: next.meetingPlace
      }));
      if (next.healthProfiles !== previous.healthProfiles) {
        await saveHealth(userId, next.healthProfiles, previous.healthProfiles);
      }
      await AsyncStorage.setItem(pendingKey(userId), JSON.stringify(pendingRef.current));
    });
    saveQueue.current = operation.catch(() => {});
    return operation;
  }

  function update(next: ModuleSnapshot, changes: PendingChange[]) {
    const previous = snapshotRef.current;
    snapshotRef.current = next;
    setSnapshot(next);
    if (changes.length) {
      const keys = new Set(changes.map(change => `${change.kind}/${change.id}`));
      pendingRef.current = pendingRef.current.filter(change => !keys.has(`${change.kind}/${change.id}`)).concat(changes);
    }
    const operation = persist(next, previous);
    if (changes.length) scheduleSync();
    return operation;
  }

  function scheduleSync() {
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => { void syncNow(); }, 900);
  }

  async function syncNow() {
    if (!loaded || syncBusy.current) return;
    syncBusy.current = true;
    let succeeded = false;
    try {
      await saveQueue.current;
      const home = await ensureHome(userId);
      if (home.created) {
        const defaults = snapshotRef.current.safetyItems
          .filter(item => !pendingRef.current.some(change => change.kind === 'safety' && change.id === item.id))
          .map(item => ({ kind: 'safety', id: item.id, action: 'upsert' } as PendingChange));
        pendingRef.current = pendingRef.current.concat(defaults);
        await AsyncStorage.setItem(pendingKey(userId), JSON.stringify(pendingRef.current));
      }
      while (pendingRef.current.length) {
        const change = pendingRef.current[0];
        await writeChange(home.id, change, snapshotRef.current);
        pendingRef.current = pendingRef.current.filter(item => item !== change);
        await AsyncStorage.setItem(pendingKey(userId), JSON.stringify(pendingRef.current));
      }
      const remote = await readModules(home.id);
      if (pendingRef.current.length === 0) await update(remote, []);
      setSyncError(false);
      setHealthError(false);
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
      AsyncStorage.getItem(localKey(userId)),
      AsyncStorage.getItem(pendingKey(userId)),
      loadHealth(userId),
      AsyncStorage.getItem(importedKey(userId)),
      AsyncStorage.multiGet(['@sinkak/priority-contacts/v1', '@sinkak/health-index/v1', '@sinkak/safety-plan/v1', '@sinkak/app-data/v1'])
    ]).then(([raw, pendingRaw, health, imported, old]) => {
      if (!active) return;
      const cached = raw ? JSON.parse(raw) : null;
      const next: ModuleSnapshot = {
        contacts: Array.isArray(cached?.contacts) ? cached.contacts.filter(validContact) : [],
        healthProfiles: health,
        safetyItems: Array.isArray(cached?.safetyItems) ? cached.safetyItems.filter(validSafety) : initialSafetyItems,
        messageDraft: typeof cached?.messageDraft === 'string' ? cached.messageDraft : defaultMessage,
        meetingPlace: typeof cached?.meetingPlace === 'string' ? cached.meetingPlace : ''
      };
      const savedPending: unknown = pendingRaw ? JSON.parse(pendingRaw) : [];
      pendingRef.current = Array.isArray(savedPending) ? savedPending.filter(item =>
        item && ['contact', 'health', 'safety', 'home'].includes(item.kind) &&
        typeof item.id === 'string' && ['upsert', 'delete'].includes(item.action)
      ) : [];
      snapshotRef.current = next;
      setSnapshot(next);
      setLegacyAvailable(!imported && old.some(([, value]) => value !== null));
      setLoaded(true);
    }).catch(() => {
      if (!active) return;
      setHealthError(true);
      setSyncError(true);
      setLoaded(true);
    });
    return () => { active = false; if (syncTimer.current) clearTimeout(syncTimer.current); };
  }, [userId]);

  useEffect(() => {
    if (!loaded) return;
    void syncNow();
    const interval = setInterval(() => { void syncNow(); }, 30000);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void syncNow();
    });
    return () => { clearInterval(interval); subscription.remove(); };
  }, [loaded, userId]);

  const setContacts: Dispatch<SetStateAction<Contact[]>> = action => {
    if (!loaded) return;
    const before = snapshotRef.current;
    const contacts = typeof action === 'function' ? action(before.contacts) : action;
    void update({ ...before, contacts }, changesFor('contact', before.contacts, contacts)).catch(() => setSyncError(true));
  };
  const setSafetyItems: Dispatch<SetStateAction<SafetyItem[]>> = action => {
    if (!loaded) return;
    const before = snapshotRef.current;
    const safetyItems = typeof action === 'function' ? action(before.safetyItems) : action;
    void update({ ...before, safetyItems }, changesFor('safety', before.safetyItems, safetyItems)).catch(() => setSyncError(true));
  };
  const setMessageDraft: Dispatch<SetStateAction<string>> = action => {
    if (!loaded) return;
    const before = snapshotRef.current;
    const messageDraft = typeof action === 'function' ? action(before.messageDraft) : action;
    if (messageDraft !== before.messageDraft) void update({ ...before, messageDraft }, [{ kind: 'home', id: 'home', action: 'upsert' }]).catch(() => setSyncError(true));
  };
  const setMeetingPlace: Dispatch<SetStateAction<string>> = action => {
    if (!loaded) return;
    const before = snapshotRef.current;
    const meetingPlace = typeof action === 'function' ? action(before.meetingPlace) : action;
    if (meetingPlace !== before.meetingPlace) void update({ ...before, meetingPlace }, [{ kind: 'home', id: 'home', action: 'upsert' }]).catch(() => setSyncError(true));
  };

  async function saveHealthProfile(profile: HealthProfile): Promise<boolean> {
    if (!loaded || healthError) return false;
    const before = snapshotRef.current;
    const healthProfiles = before.healthProfiles.some(item => item.id === profile.id)
      ? before.healthProfiles.map(item => item.id === profile.id ? profile : item)
      : [...before.healthProfiles, profile];
    try {
      await update({ ...before, healthProfiles }, [{ kind: 'health', id: profile.id, action: 'upsert' }]);
      return true;
    } catch { setHealthError(true); return false; }
  }

  async function removeHealthProfile(id: string): Promise<boolean> {
    if (!loaded || healthError) return false;
    const before = snapshotRef.current;
    try {
      await update({ ...before, healthProfiles: before.healthProfiles.filter(item => item.id !== id) },
        [{ kind: 'health', id, action: 'delete' }]);
      return true;
    } catch { setHealthError(true); return false; }
  }

  async function importLegacy(): Promise<boolean> {
    try {
      const [contactsRaw, healthRaw, safetyRaw] = await Promise.all([
        AsyncStorage.getItem('@sinkak/priority-contacts/v1'),
        AsyncStorage.getItem('@sinkak/health-index/v1'),
        AsyncStorage.getItem('@sinkak/safety-plan/v1')
      ]);
      const oldContacts: unknown = contactsRaw ? JSON.parse(contactsRaw) : [];
      const oldHealthIds: unknown = healthRaw ? JSON.parse(healthRaw) : [];
      const oldSafety: unknown = safetyRaw ? JSON.parse(safetyRaw) : [];
      if (!Array.isArray(oldHealthIds) || !oldHealthIds.every(id => typeof id === 'string')) throw new Error('Invalid legacy health index');
      const oldHealth = await Promise.all(oldHealthIds.map(id => SecureStore.getItemAsync(`sinkak.health.${id.replace(/[^a-zA-Z0-9._-]/g, '')}`)));
      const profiles = oldHealth.map(value => value ? JSON.parse(value) as unknown : null);
      if (profiles.some(item => !validHealth(item))) throw new Error('Invalid legacy health profile');
      const before = snapshotRef.current;
      const contacts = [...before.contacts];
      if (Array.isArray(oldContacts)) for (const item of oldContacts.filter(validContact)) {
        if (contacts.length < 5 && !contacts.some(current => current.phone === item.phone)) contacts.push({ ...item, id: newId() });
      }
      const healthProfiles = [...before.healthProfiles, ...(profiles as HealthProfile[]).map(item => ({ ...item, id: newId() }))];
      const safetyItems = [...before.safetyItems];
      if (Array.isArray(oldSafety)) for (const item of oldSafety.filter(validSafety)) {
        const index = safetyItems.findIndex(current => current.id === item.id);
        if (index >= 0) safetyItems[index] = item;
        else safetyItems.push(item);
      }
      const next = { ...before, contacts, healthProfiles, safetyItems };
      const changes = [
        ...changesFor('contact', before.contacts, contacts),
        ...changesFor('health', before.healthProfiles, healthProfiles),
        ...changesFor('safety', before.safetyItems, safetyItems)
      ];
      await update(next, changes);
      await AsyncStorage.setItem(importedKey(userId), '1');
      setLegacyAvailable(false);
      return true;
    } catch { return false; }
  }

  const value = useMemo<SyncedData>(() => ({
    ...snapshot, setContacts, contactsLoaded: loaded, setMessageDraft, setMeetingPlace,
    healthLoaded: loaded && !healthError, healthError,
    retryHealthProfiles: () => { void syncNow(); }, saveHealthProfile, removeHealthProfile,
    safetyLoaded: loaded, safetyError: false, setSafetyItems,
    syncError, syncNow, legacyAvailable, importLegacy
  }), [snapshot, loaded, healthError, syncError, legacyAvailable]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function usePrototypeData() {
  const data = useContext(Context);
  if (!data) throw new Error('PrototypeProvider is missing');
  return data;
}

export function newId() { return randomUUID(); }
