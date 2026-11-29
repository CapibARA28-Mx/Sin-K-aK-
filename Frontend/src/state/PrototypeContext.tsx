import { createContext, useContext, useMemo, useState } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';

export type Contact = { id: string; name: string; phone: string; relationship: string };
export type HealthProfile = {
  id: string; name: string; priority: string; medications: string; equipment: string; plan: string;
};

type PrototypeData = {
  contacts: Contact[];
  setContacts: Dispatch<SetStateAction<Contact[]>>;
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

export function PrototypeProvider({ children }: { children: ReactNode }) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [messageDraft, setMessageDraft] = useState('Hola, hubo un apagón en mi zona. Estoy bien. Te avisaré cuando tenga más información.');
  const [meetingPlace, setMeetingPlace] = useState('');
  const [healthProfiles, setHealthProfiles] = useState<HealthProfile[]>([]);
  const [completedSafetyItems, setCompletedSafetyItems] = useState<string[]>([]);
  const value = useMemo(() => ({
    contacts, setContacts, messageDraft, setMessageDraft, meetingPlace, setMeetingPlace,
    healthProfiles, setHealthProfiles, completedSafetyItems, setCompletedSafetyItems
  }), [contacts, messageDraft, meetingPlace, healthProfiles, completedSafetyItems]);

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
