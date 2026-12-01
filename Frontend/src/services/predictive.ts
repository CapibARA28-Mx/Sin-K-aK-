import { supabase } from './supabase';

export type CurrentPrediction = {
  area: string;
  source: 'synthetic_demo';
  weather_source: 'open_meteo';
  risk_percent: number;
  level: 'bajo' | 'medio' | 'alto';
  season: 'lluvias' | 'secas';
  forecast_hours: number;
  calculated_at: string;
  conditions: {
    rain_mm: number;
    wind_kmh: number;
    temperature_c: number;
    storm_forecast: boolean;
    planned_maintenance: boolean;
    rainy_season: boolean;
  };
  notice: string;
};

export async function predictCurrentRisk(latitude: number, longitude: number): Promise<CurrentPrediction> {
  const baseUrl = process.env.EXPO_PUBLIC_LUMI_API_URL?.trim().replace(/\/+$/, '');
  if (!baseUrl) throw new Error('Configura la dirección de la API Python para consultar la estimación.');
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Inicia sesión para consultar la estimación.');

  // Weather needs only an approximate position; no precise GPS coordinates are sent.
  const lat = Math.round(latitude * 100) / 100;
  const lon = Math.round(longitude * 100) / 100;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);
  try {
    let response: Response;
    try {
      response = await fetch(`${baseUrl}/api/predictive/current?latitude=${lat}&longitude=${lon}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
        signal: controller.signal
      });
    } catch {
      throw new Error('No se pudo conectar con la API Python. Comprueba que esté encendida y que el celular use la misma red.');
    }
    if (!response.ok) {
      if (response.status === 503) throw new Error('No se pudo consultar el clima. Intenta de nuevo más tarde.');
      throw new Error('No se pudo calcular la estimación.');
    }
    const data: unknown = await response.json();
    if (!data || typeof data !== 'object') throw new Error('La respuesta de la estimación no es válida.');
    const result = data as Record<string, unknown>;
    if (result.source !== 'synthetic_demo' || result.weather_source !== 'open_meteo' ||
      typeof result.risk_percent !== 'number' || !Number.isFinite(result.risk_percent) ||
      result.risk_percent < 0 || result.risk_percent > 100 ||
      !['bajo', 'medio', 'alto'].includes(String(result.level)) || typeof result.notice !== 'string') {
      throw new Error('La respuesta de la estimación no es válida.');
    }
    return result as CurrentPrediction;
  } finally {
    clearTimeout(timeout);
  }
}
