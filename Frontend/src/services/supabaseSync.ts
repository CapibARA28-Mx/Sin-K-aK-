import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  deleteImageFromBucket,
  extractFoodBucketPath,
  isSupabaseConfigured,
  supabase
} from '../lib/supabase';
import type { HouseholdFoodItem } from '../mocks/alimentos';
import {
  calculateShelfLifeStats,
  getCurrentDaysInStorage,
  type FoodCatalogItem
} from '../mocks/foodCatalog';
import type { OutageReportForm } from '../mocks/reportes';
import type { TrackedModuleId } from '../features/dashboard/components/ModuleRingsSection';

export const EXPIRED_IMAGE_CLEANUP_DAYS = 7;

const PROFILE_ID_KEY = '@sinkak/supabase-profile-id/v1';
const ACTIVE_SESSION_KEY = '@sinkak/supabase-outage-session-id/v1';
const ACTIVE_REPORT_KEY = '@sinkak/supabase-cfe-report-id/v1';

let cachedProfileId: string | null = null;
let cachedUserId: string | null = null;

export async function resetSupabaseProfileCache(): Promise<void> {
  cachedProfileId = null;
  cachedUserId = null;
  await AsyncStorage.multiRemove([PROFILE_ID_KEY, ACTIVE_SESSION_KEY, ACTIVE_REPORT_KEY]);
}

export async function ensureSupabaseHomeProfile(): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  try {
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData.user?.id;
    if (!userId) return null;

    if (cachedProfileId && cachedUserId === userId) {
      return cachedProfileId;
    }

    const { data: existing, error: fetchError } = await supabase
      .from('home_profiles')
      .select('id')
      .eq('user_id', userId)
      .maybeSingle();

    if (!fetchError && existing?.id) {
      cachedProfileId = String(existing.id);
      cachedUserId = userId;
      await AsyncStorage.setItem(PROFILE_ID_KEY, cachedProfileId);
      return cachedProfileId;
    }

    const { data: created, error: insertError } = await supabase
      .from('home_profiles')
      .insert({ user_id: userId })
      .select('id')
      .single();

    if (insertError || !created?.id) return null;

    cachedProfileId = String(created.id);
    cachedUserId = userId;
    await AsyncStorage.setItem(PROFILE_ID_KEY, cachedProfileId);
    return cachedProfileId;
  } catch {
    return null;
  }
}

export async function fetchFoodCatalogFromSupabase(): Promise<FoodCatalogItem[] | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  try {
    const { data, error } = await supabase
      .from('food_catalog')
      .select('id, slug, name, category, refrigerator_days, freezer_days, default_priority, tip, image_url')
      .order('name', { ascending: true });

    if (error || !data || data.length === 0) return null;

    return data.map(row => ({
      id: String(row.id),
      name: String(row.name),
      category: String(row.category),
      refrigeratorDays: Number(row.refrigerator_days),
      freezerDays: Number(row.freezer_days),
      defaultPriority: row.default_priority as FoodCatalogItem['defaultPriority'],
      tip: String(row.tip ?? ''),
      imageUrl: String(row.image_url ?? '')
    }));
  } catch {
    return null;
  }
}

export async function syncHouseholdFoodsToSupabase(
  items: HouseholdFoodItem[]
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  const profileId = await ensureSupabaseHomeProfile();
  if (!profileId) return;

  try {
    await supabase.from('household_foods').delete().eq('profile_id', profileId);

    if (items.length === 0) return;

    const rows = items.map(item => ({
      profile_id: profileId,
      name: item.name,
      storage_location: item.storage,
      priority: item.priority,
      shelf_life_days: item.shelfLifeDays,
      days_in_storage: item.daysInStorage,
      purchase_date: null,
      recorded_at: item.recordedAt ?? new Date().toISOString(),
      image_url: item.imageUrl ?? null,
      note: item.note,
      reviewed: item.reviewed
    }));

    await supabase.from('household_foods').insert(rows);
  } catch {
    // Mantiene persistencia local offline sin interrumpir al usuario.
  }
}

export async function syncOutageStateToSupabase(
  outageStartedAt: string | null,
  reviewedModules: Record<TrackedModuleId, boolean>
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  const profileId = await ensureSupabaseHomeProfile();
  if (!profileId) return;

  try {
    const existingSessionId = await AsyncStorage.getItem(ACTIVE_SESSION_KEY);

    if (outageStartedAt) {
      let sessionId = existingSessionId;
      if (!sessionId) {
        const { data } = await supabase
          .from('outage_sessions')
          .insert({
            profile_id: profileId,
            status: 'active',
            started_at: outageStartedAt
          })
          .select('id')
          .single();

        if (data?.id) {
          sessionId = String(data.id);
          await AsyncStorage.setItem(ACTIVE_SESSION_KEY, sessionId);
        }
      }

      if (sessionId) {
        const checks = (Object.keys(reviewedModules) as TrackedModuleId[]).map(moduleId => ({
          outage_session_id: sessionId,
          module_id: moduleId,
          reviewed: reviewedModules[moduleId],
          reviewed_at: reviewedModules[moduleId] ? new Date().toISOString() : null
        }));

        await supabase
          .from('outage_module_checks')
          .upsert(checks, { onConflict: 'outage_session_id,module_id' });
      }
    } else if (existingSessionId) {
      await supabase
        .from('outage_sessions')
        .update({
          status: 'finished',
          ended_at: new Date().toISOString()
        })
        .eq('id', existingSessionId);
      await AsyncStorage.removeItem(ACTIVE_SESSION_KEY);
    }
  } catch {
    // Mantiene persistencia local offline sin interrumpir al usuario.
  }
}

export async function syncCfeReportToSupabase(
  form: OutageReportForm | null
): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !form) return;
  const profileId = await ensureSupabaseHomeProfile();
  if (!profileId) return;

  try {
    const existingReportId = await AsyncStorage.getItem(ACTIVE_REPORT_KEY);
    const activeSessionId = await AsyncStorage.getItem(ACTIVE_SESSION_KEY);

    await supabase
      .from('home_profiles')
      .update({
        titular: form.titular,
        numero_servicio_rpu: form.numeroServicio,
        direccion_completa: form.ubicacion,
        referencia_visual: form.referenciaVisual,
        telefono_contacto: form.telefonoContacto,
        perfil_configurado: Boolean(form.numeroServicio.trim() || form.ubicacion.trim())
      })
      .eq('id', profileId);

    const payload = {
      profile_id: profileId,
      outage_session_id: activeSessionId,
      numero_servicio_rpu: form.numeroServicio,
      titular: form.titular,
      direccion_completa: form.ubicacion,
      referencia_visual: form.referenciaVisual,
      telefono_contacto: form.telefonoContacto,
      outage_date: form.fecha,
      outage_start_time: form.horaInicio,
      estimated_duration: form.duracionEstimada,
      failure_description: form.descripcionFalla,
      observations: form.observaciones
    };

    if (existingReportId) {
      await supabase.from('cfe_reports').update(payload).eq('id', existingReportId);
    } else {
      const { data } = await supabase
        .from('cfe_reports')
        .insert(payload)
        .select('id')
        .single();
      if (data?.id) {
        await AsyncStorage.setItem(ACTIVE_REPORT_KEY, String(data.id));
      }
    }
  } catch {
    // Mantiene persistencia local offline sin interrumpir al usuario.
  }
}

export async function cleanupLongExpiredFoodImages(
  items: HouseholdFoodItem[]
): Promise<{ cleanedIds: string[] }> {
  if (!isSupabaseConfigured || !supabase || items.length === 0) {
    return { cleanedIds: [] };
  }

  const cleanedIds: string[] = [];

  for (const item of items) {
    if (!extractFoodBucketPath(item.imageUrl)) continue;
    const currentDays = getCurrentDaysInStorage(item.daysInStorage, item.recordedAt);
    const stats = calculateShelfLifeStats(item.shelfLifeDays, currentDays);

    if (stats.remainingDays <= -EXPIRED_IMAGE_CLEANUP_DAYS) {
      const deleted = await deleteImageFromBucket(item.imageUrl);
      if (deleted) {
        cleanedIds.push(item.id);
      }
    }
  }

  return { cleanedIds };
}
