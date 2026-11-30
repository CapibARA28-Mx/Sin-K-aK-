import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as ImageManipulator from 'expo-image-manipulator';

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

function slugifySegment(value: string): string {
  const normalized = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return normalized.slice(0, 40) || 'alimento';
}

export function buildOrderedFoodImagePath(
  storageLocation: string,
  foodName: string,
  itemId: string
): string {
  const now = new Date();
  const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const folder = slugifySegment(storageLocation);
  const nameSlug = slugifySegment(foodName);
  const safeId = slugifySegment(itemId);
  return `foods/${yearMonth}/${folder}/${nameSlug}-${safeId}.png`;
}

export async function uploadImageToBucket(
  localUri: string,
  storagePath: string
): Promise<string | null> {
  if (!supabase) return null;

  // Convierte cualquier formato (.jpg, .heic, etc.) a PNG estándar y optimiza tamaño.
  const manipulated = await ImageManipulator.manipulateAsync(
    localUri,
    [{ resize: { width: 800 } }],
    {
      compress: 0.85,
      format: ImageManipulator.SaveFormat.PNG
    }
  );

  const response = await fetch(manipulated.uri);
  const arrayBuffer = await response.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  const finalPath = storagePath.replace(/\.[a-z0-9]+$/i, '.png');

  const { error } = await supabase.storage
    .from(FOOD_IMAGES_BUCKET)
    .upload(finalPath, bytes, {
      contentType: 'image/png',
      cacheControl: '3600',
      upsert: true
    });

  if (error) {
    throw error;
  }

  const { data } = supabase.storage
    .from(FOOD_IMAGES_BUCKET)
    .getPublicUrl(finalPath);

  return data.publicUrl;
}

export function extractFoodBucketPath(imageUrl?: string): string | null {
  if (!imageUrl) return null;
  const marker = `/storage/v1/object/public/${FOOD_IMAGES_BUCKET}/`;
  const index = imageUrl.indexOf(marker);
  if (index === -1) return null;
  const rawPath = imageUrl.slice(index + marker.length).split('?')[0];
  return rawPath ? decodeURIComponent(rawPath) : null;
}

export async function deleteImageFromBucket(imageUrl?: string): Promise<boolean> {
  if (!supabase || !imageUrl) return false;
  const storagePath = extractFoodBucketPath(imageUrl);
  if (!storagePath) return false;

  try {
    const { error } = await supabase.storage
      .from(FOOD_IMAGES_BUCKET)
      .remove([storagePath]);
    return !error;
  } catch {
    return false;
  }
}
