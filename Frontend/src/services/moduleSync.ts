import { supabase } from './supabase';
import type { Contact, HealthProfile, SafetyItem } from '../state/PrototypeContext';

export type ModuleSnapshot = {
  contacts: Contact[];
  healthProfiles: HealthProfile[];
  safetyItems: SafetyItem[];
  messageDraft: string;
  meetingPlace: string;
};

export type PendingChange = {
  kind: 'contact' | 'health' | 'safety' | 'home';
  id: string;
  action: 'upsert' | 'delete';
};

function expect<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

function requireData<T>(result: { data: T; error: { message: string } | null }): NonNullable<T> {
  const data = expect(result);
  if (data === null) throw new Error('Supabase no devolvió los datos esperados.');
  return data as NonNullable<T>;
}

export async function ensureHome(userId: string): Promise<{ id: string; created: boolean }> {
  // Esta función existe después de aplicar 002_auth_rls.sql. El esquema base
  // permite acceso sin cuenta, por eso se comprueba antes de escribir datos.
  expect(await supabase.rpc('is_my_home_profile', {
    target_profile_id: '00000000-0000-0000-0000-000000000000'
  }));
  const found = expect(await supabase.from('home_profiles').select('id').eq('user_id', userId).maybeSingle());
  if (found) return { id: found.id, created: false };

  const inserted = await supabase.from('home_profiles').insert({ user_id: userId }).select('id').single();
  if (!inserted.error) return { id: inserted.data.id, created: true };

  // Otro dispositivo pudo crear el hogar al mismo tiempo.
  const retry = requireData(await supabase.from('home_profiles').select('id').eq('user_id', userId).single());
  return { id: retry.id, created: false };
}

export async function writeChange(profileId: string, change: PendingChange, snapshot: ModuleSnapshot): Promise<void> {
  if (change.kind === 'home') {
    expect(await supabase.from('home_profiles').update({
      message_draft: snapshot.messageDraft,
      meeting_place: snapshot.meetingPlace
    }).eq('id', profileId));
    return;
  }

  if (change.kind === 'contact') {
    const item = snapshot.contacts.find(entry => entry.id === change.id);
    if (change.action === 'delete' || !item) {
      expect(await supabase.from('priority_contacts').delete().eq('id', change.id).eq('profile_id', profileId));
    } else {
      expect(await supabase.from('priority_contacts').upsert({
        id: item.id, profile_id: profileId, name: item.name, phone: item.phone, relationship: item.relationship
      }));
    }
  } else if (change.kind === 'health') {
    const item = snapshot.healthProfiles.find(entry => entry.id === change.id);
    if (change.action === 'delete' || !item) {
      expect(await supabase.from('health_profiles').delete().eq('id', change.id).eq('profile_id', profileId));
    } else {
      expect(await supabase.from('health_profiles').upsert({
        id: item.id, profile_id: profileId, name: item.name, priority: item.priority,
        medications: item.medications, equipment: item.equipment, plan: item.plan,
        support_contact: item.supportContact, support_phone: item.supportPhone,
        equipment_ready: item.equipmentReady, medication_plan_ready: item.medicationPlanReady
      }));
    }
  } else {
    const item = snapshot.safetyItems.find(entry => entry.id === change.id);
    if (change.action === 'delete' || !item) {
      expect(await supabase.from('safety_items').delete().eq('item_key', change.id).eq('profile_id', profileId));
    } else {
      expect(await supabase.from('safety_items').upsert({
        profile_id: profileId, item_key: item.id, label: item.label,
        location: item.location, ready: item.ready
      }, { onConflict: 'profile_id,item_key' }));
    }
  }
}

export async function readModules(profileId: string): Promise<ModuleSnapshot> {
  const [homeResult, contactsResult, healthResult, safetyResult] = await Promise.all([
    supabase.from('home_profiles').select('message_draft,meeting_place').eq('id', profileId).single(),
    supabase.from('priority_contacts').select('id,name,phone,relationship').eq('profile_id', profileId).order('created_at'),
    supabase.from('health_profiles').select('id,name,priority,medications,equipment,plan,support_contact,support_phone,equipment_ready,medication_plan_ready').eq('profile_id', profileId).order('created_at'),
    supabase.from('safety_items').select('item_key,label,location,ready').eq('profile_id', profileId).order('updated_at')
  ]);
  const home = requireData(homeResult);
  const contacts = requireData(contactsResult);
  const health = requireData(healthResult);
  const safety = requireData(safetyResult);
  return {
    contacts: contacts.map(row => ({ id: row.id, name: row.name, phone: row.phone, relationship: row.relationship })),
    healthProfiles: health.map(row => ({
      id: row.id, name: row.name, priority: row.priority, medications: row.medications,
      equipment: row.equipment, plan: row.plan, supportContact: row.support_contact,
      supportPhone: row.support_phone, equipmentReady: row.equipment_ready,
      medicationPlanReady: row.medication_plan_ready
    })),
    safetyItems: safety.map(row => ({ id: row.item_key, label: row.label, location: row.location, ready: row.ready })),
    messageDraft: home.message_draft,
    meetingPlace: home.meeting_place
  };
}
