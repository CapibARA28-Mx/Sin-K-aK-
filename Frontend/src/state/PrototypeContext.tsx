import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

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

type PrototypeData = {
  contacts: Contact[];
  setContacts: Dispatch<SetStateAction<Contact[]>>;
  contactsLoaded: boolean;
  messageDraft: string;
  setMessageDraft: Dispatch<SetStateAction<string>>;
  meetingPlace: string;
  setMeetingPlace: Dispatch<SetStateAction<string>>;
  healthProfiles: HealthProfile[];
  healthLoaded: boolean;
  healthError: boolean;
  retryHealthProfiles: () => void;
  saveHealthProfile: (profile: HealthProfile) => Promise<boolean>;
  removeHealthProfile: (id: string) => Promise<boolean>;
  safetyItems: SafetyItem[];
  safetyLoaded: boolean;
  safetyError: boolean;
  setSafetyItems: Dispatch<SetStateAction<SafetyItem[]>>;
};

const Context = createContext<PrototypeData | null>(null);
const CONTACTS_STORAGE_KEY = '@sinkak/priority-contacts/v1';
const HEALTH_INDEX_KEY = '@sinkak/health-index/v1';
const SAFETY_STORAGE_KEY = '@sinkak/safety-plan/v1';
const healthKey = (id: string) => `sinkak.health.${id.replace(/[^a-zA-Z0-9._-]/g, '')}`;

function isHealthProfile(item: unknown): item is HealthProfile {
  if (!item || typeof item !== 'object') return false;
  const value = item as Record<string, unknown>;
  return ['id', 'name', 'priority', 'medications', 'equipment', 'plan', 'supportContact', 'supportPhone']
    .every(key => typeof value[key] === 'string') &&
    typeof value.equipmentReady === 'boolean' && typeof value.medicationPlanReady === 'boolean';
}

export function PrototypeProvider({ children }: { children: ReactNode }) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactsLoaded, setContactsLoaded] = useState(false);
  const [messageDraft, setMessageDraft] = useState('Hola, hubo un apagón en mi zona. Estoy bien. Te avisaré cuando tenga más información.');
  const [meetingPlace, setMeetingPlace] = useState('');
  const [healthProfiles, setHealthProfiles] = useState<HealthProfile[]>([]);
  const [healthLoaded, setHealthLoaded] = useState(false);
  const [healthError, setHealthError] = useState(false);
  const [healthLoadAttempt, setHealthLoadAttempt] = useState(0);
  const healthRef = useRef<HealthProfile[]>([]);
  const healthQueue = useRef<Promise<void>>(Promise.resolve());
  const [safetyItems, setSafetyItems] = useState<SafetyItem[]>(initialSafetyItems);
  const [safetyLoaded, setSafetyLoaded] = useState(false);
  const [safetyError, setSafetyError] = useState(false);
  const safetyQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(CONTACTS_STORAGE_KEY)
      .then(value => {
        if (!active || !value) return;
        const saved: unknown = JSON.parse(value);
        if (Array.isArray(saved)) {
          setContacts(saved.filter((item): item is Contact =>
            typeof item?.id === 'string' && typeof item?.name === 'string' &&
            typeof item?.phone === 'string' && typeof item?.relationship === 'string'
          ));
        }
      })
      .catch(() => Alert.alert('Contactos no disponibles', 'No se pudo cargar la lista guardada en este teléfono.'))
      .finally(() => { if (active) setContactsLoaded(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!contactsLoaded) return;
    AsyncStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(contacts))
      .catch(() => Alert.alert('No se pudo guardar', 'Los cambios en contactos podrían perderse al cerrar la app.'));
  }, [contacts, contactsLoaded]);

  useEffect(() => {
    let active = true;
    setHealthLoaded(false);
    setHealthError(false);
    AsyncStorage.getItem(HEALTH_INDEX_KEY)
      .then(async value => {
        const ids: unknown = value ? JSON.parse(value) : [];
        if (!Array.isArray(ids) || !ids.every(id => typeof id === 'string') || new Set(ids).size !== ids.length) {
          throw new Error('Invalid health index');
        }
        const records = await Promise.all(ids.map(id => SecureStore.getItemAsync(healthKey(id))));
        if (!active) return;
        const profiles = records.map((record, index) => {
          if (!record) throw new Error('Missing health profile');
          const item: unknown = JSON.parse(record);
          if (!isHealthProfile(item) || item.id !== ids[index]) throw new Error('Invalid health profile');
          return item;
        });
        healthRef.current = profiles;
        setHealthProfiles(profiles);
        setHealthLoaded(true);
      })
      .catch(() => { if (active) setHealthError(true); });
    return () => { active = false; };
  }, [healthLoadAttempt]);

  async function queueHealthChange(change: () => Promise<void>): Promise<boolean> {
    if (!healthLoaded || healthError) return false;
    const operation = healthQueue.current.then(change);
    healthQueue.current = operation.catch(() => {});
    try { await operation; return true; }
    catch {
      Alert.alert('No se pudo guardar', 'La ficha no cambió. Inténtalo de nuevo.');
      return false;
    }
  }

  function saveHealthProfile(profile: HealthProfile) {
    return queueHealthChange(async () => {
      const current = healthRef.current;
      const exists = current.some(item => item.id === profile.id);
      const next = exists ? current.map(item => item.id === profile.id ? profile : item) : [...current, profile];
      await SecureStore.setItemAsync(healthKey(profile.id), JSON.stringify(profile));
      if (!exists) {
        try {
          await AsyncStorage.setItem(HEALTH_INDEX_KEY, JSON.stringify(next.map(item => item.id)));
        } catch (error) {
          try { await SecureStore.deleteItemAsync(healthKey(profile.id)); }
          catch { setHealthLoaded(false); setHealthError(true); }
          throw error;
        }
      }
      healthRef.current = next;
      setHealthProfiles(next);
    });
  }

  function removeHealthProfile(id: string) {
    return queueHealthChange(async () => {
      const current = healthRef.current;
      const next = current.filter(item => item.id !== id);
      await AsyncStorage.setItem(HEALTH_INDEX_KEY, JSON.stringify(next.map(item => item.id)));
      try {
        await SecureStore.deleteItemAsync(healthKey(id));
      } catch (error) {
        try { await AsyncStorage.setItem(HEALTH_INDEX_KEY, JSON.stringify(current.map(item => item.id))); }
        catch { setHealthLoaded(false); setHealthError(true); }
        throw error;
      }
      healthRef.current = next;
      setHealthProfiles(next);
    });
  }

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(SAFETY_STORAGE_KEY)
      .then(value => {
        if (!active) return;
        if (!value) { setSafetyLoaded(true); return; }
        const saved: unknown = JSON.parse(value);
        if (!Array.isArray(saved)) throw new Error('Invalid safety plan');
        const valid = saved.filter((item): item is SafetyItem =>
          typeof item?.id === 'string' && typeof item?.label === 'string' &&
          typeof item?.location === 'string' && typeof item?.ready === 'boolean'
        );
        setSafetyItems(valid);
        setSafetyLoaded(true);
      })
      .catch(() => { if (active) setSafetyError(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!safetyLoaded) return;
    const serialized = JSON.stringify(safetyItems);
    const operation = safetyQueue.current.then(() => AsyncStorage.setItem(SAFETY_STORAGE_KEY, serialized));
    safetyQueue.current = operation.catch(() => {});
    operation
      .catch(() => Alert.alert('No se pudo guardar', 'El plan de seguridad podría perderse al cerrar la app.'));
  }, [safetyItems, safetyLoaded]);

  const value = useMemo(() => ({
    contacts, setContacts, contactsLoaded, messageDraft, setMessageDraft, meetingPlace, setMeetingPlace,
    healthProfiles, healthLoaded, healthError,
    retryHealthProfiles: () => setHealthLoadAttempt(attempt => attempt + 1),
    saveHealthProfile, removeHealthProfile,
    safetyItems, safetyLoaded, safetyError, setSafetyItems
  }), [contacts, contactsLoaded, messageDraft, meetingPlace, healthProfiles, healthLoaded, healthError, safetyItems, safetyLoaded, safetyError]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function usePrototypeData() {
  const data = useContext(Context);
  if (!data) throw new Error('PrototypeProvider is missing');
  return data;
}

export function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
