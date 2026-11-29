import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Contact = { id: string; name: string; phone: string; relationship: string };
export type HealthProfile = {
  id: string; name: string; priority: string; medications: string; equipment: string; plan: string;
};

type PrototypeData = {
  contacts: Contact[];
  setContacts: Dispatch<SetStateAction<Contact[]>>;
  contactsLoaded: boolean;
  messageDraft: string;
  setMessageDraft: Dispatch<SetStateAction<string>>;
  meetingPlace: string;
  setMeetingPlace: Dispatch<SetStateAction<string>>;
  healthProfiles: HealthProfile[];
  setHealthProfiles: Dispatch<SetStateAction<HealthProfile[]>>;
  completedSafetyItems: string[];
  setCompletedSafetyItems: Dispatch<SetStateAction<string[]>>;
};

const Context = createContext<PrototypeData | null>(null);
const CONTACTS_STORAGE_KEY = '@sinkak/priority-contacts/v1';

export function PrototypeProvider({ children }: { children: ReactNode }) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactsLoaded, setContactsLoaded] = useState(false);
  const [messageDraft, setMessageDraft] = useState('Hola, hubo un apagón en mi zona. Estoy bien. Te avisaré cuando tenga más información.');
  const [meetingPlace, setMeetingPlace] = useState('');
  const [healthProfiles, setHealthProfiles] = useState<HealthProfile[]>([]);
  const [completedSafetyItems, setCompletedSafetyItems] = useState<string[]>([]);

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

  const value = useMemo(() => ({
    contacts, setContacts, contactsLoaded, messageDraft, setMessageDraft, meetingPlace, setMeetingPlace,
    healthProfiles, setHealthProfiles, completedSafetyItems, setCompletedSafetyItems
  }), [contacts, contactsLoaded, messageDraft, meetingPlace, healthProfiles, completedSafetyItems]);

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
