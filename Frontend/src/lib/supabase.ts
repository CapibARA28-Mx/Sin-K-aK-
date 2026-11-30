import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const FOOD_IMAGES_BUCKET = 'food-images';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false
      }
    })
  : null;

export async function uploadImageToBucket(
  localUri: string,
  storagePath: string,
  contentType = 'image/jpeg'
): Promise<string | null> {
  if (!supabase) return null;

  const response = await fetch(localUri);
  const arrayBuffer = await response.arrayBuffer();

  const { error } = await supabase.storage
    .from(FOOD_IMAGES_BUCKET)
    .upload(storagePath, arrayBuffer, {
      contentType,
      upsert: true
    });

  if (error) {
    throw error;
  }

  const { data } = supabase.storage
    .from(FOOD_IMAGES_BUCKET)
    .getPublicUrl(storagePath);

  return data.publicUrl;
}
