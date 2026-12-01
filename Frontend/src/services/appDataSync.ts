import type { HouseholdFoodItem } from '../mocks/alimentos';
import type { OutageReportForm } from '../mocks/reportes';
import { buildOrderedFoodImagePath, uploadImageToBucket } from '../lib/supabase';
import { initialAppData, parseStoredAppData, type AppData } from '../state/appData';
import { fromDbDate, toDbDate } from '../state/appDataSyncLogic';
import { supabase } from './supabase';

export type AppChange = { kind: 'food' | 'report' | 'dashboard'; id: string; action: 'upsert' | 'delete' };

function dataOrThrow<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

function requiredData<T>(result: { data: T | null; error: { message: string } | null }): T {
  const data = dataOrThrow(result);
  if (data === null) throw new Error('Supabase no devolvió los datos esperados.');
  return data;
}

export async function readAppData(profileId: string): Promise<{ data: AppData; hasDashboard: boolean }> {
  const [homeResult, foodsResult, reportResult] = await Promise.all([
    supabase.from('home_profiles').select('dashboard_state').eq('id', profileId).single(),
    supabase.from('household_foods').select('id,name,storage_location,priority,note,reviewed,image_url,shelf_life_days,days_in_storage,recorded_at,purchase_date').eq('profile_id', profileId).order('created_at', { ascending: false }),
    supabase.from('cfe_reports').select('numero_servicio_rpu,titular,direccion_completa,referencia_visual,telefono_contacto,outage_date,outage_start_time,estimated_duration,failure_description,observations').eq('id', profileId).eq('profile_id', profileId).maybeSingle()
  ]);
  const home = requiredData(homeResult);
  const foods = requiredData(foodsResult);
  const report = dataOrThrow(reportResult);
  const dashboard = home.dashboard_state
    ? parseStoredAppData(JSON.stringify({ ...initialAppData, ...home.dashboard_state }))
    : initialAppData;
  return { hasDashboard: home.dashboard_state !== null, data: {
    ...dashboard,
    foodItems: foods.map(row => ({
      id: row.id, name: row.name, storage: row.storage_location, priority: row.priority,
      note: row.note, reviewed: row.reviewed, shelfLifeDays: row.shelf_life_days,
      daysInStorage: row.days_in_storage, ...(row.image_url ? { imageUrl: row.image_url } : {}),
      ...(row.recorded_at ? { recordedAt: row.recorded_at } : {}),
      ...(row.purchase_date ? { purchaseDate: fromDbDate(row.purchase_date) } : {})
    } as HouseholdFoodItem)),
    reportForm: report ? {
      numeroServicio: report.numero_servicio_rpu, titular: report.titular,
      ubicacion: report.direccion_completa, referenciaVisual: report.referencia_visual,
      telefonoContacto: report.telefono_contacto, fecha: report.outage_date,
      horaInicio: report.outage_start_time, duracionEstimada: report.estimated_duration,
      descripcionFalla: report.failure_description, observaciones: report.observations
    } as OutageReportForm : null
  } };
}

export async function writeAppChange(profileId: string, change: AppChange, data: AppData): Promise<void> {
  if (change.kind === 'dashboard') {
    dataOrThrow(await supabase.from('home_profiles').update({
      dashboard_state: { mode: data.mode, outageStartedAt: data.outageStartedAt,
        reviewedModules: data.reviewedModules }
    }).eq('id', profileId));
    return;
  }
  if (change.kind === 'report') {
    if (!data.reportForm) {
      dataOrThrow(await supabase.from('cfe_reports').delete().eq('id', profileId).eq('profile_id', profileId));
      return;
    }
    const form = data.reportForm;
    dataOrThrow(await supabase.from('cfe_reports').upsert({
      id: profileId, profile_id: profileId, status: 'draft',
      numero_servicio_rpu: form.numeroServicio, titular: form.titular,
      direccion_completa: form.ubicacion, referencia_visual: form.referenciaVisual,
      telefono_contacto: form.telefonoContacto, outage_date: form.fecha,
      outage_start_time: form.horaInicio, estimated_duration: form.duracionEstimada,
      failure_description: form.descripcionFalla, observations: form.observaciones
    }));
    return;
  }
  const item = data.foodItems.find(food => food.id === change.id);
  if (change.action === 'delete' || !item) {
    dataOrThrow(await supabase.from('household_foods').delete().eq('id', change.id).eq('profile_id', profileId));
  } else {
    const imageUrl = item.imageUrl && !/^https?:\/\//i.test(item.imageUrl)
      ? await uploadImageToBucket(item.imageUrl, buildOrderedFoodImagePath(item.storage, item.name, item.id))
      : item.imageUrl;
    dataOrThrow(await supabase.from('household_foods').upsert({
      id: item.id, profile_id: profileId, name: item.name, storage_location: item.storage,
      priority: item.priority, note: item.note, reviewed: item.reviewed,
      shelf_life_days: item.shelfLifeDays, days_in_storage: item.daysInStorage,
      purchase_date: toDbDate(item.purchaseDate), recorded_at: item.recordedAt ?? new Date().toISOString(),
      image_url: imageUrl ?? null, reviewed_at: item.reviewed ? new Date().toISOString() : null
    }));
  }
}
