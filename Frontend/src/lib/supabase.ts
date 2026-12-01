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

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const cleaned = base64.replace(/[^A-Za-z0-9+/]/g, '');
  const len = cleaned.length;
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  const byteLength = Math.floor((len * 3) / 4) - padding;
  const bytes = new Uint8Array(byteLength);
  let p = 0;

  for (let i = 0; i < len; i += 4) {
    const c1 = chars.indexOf(cleaned[i]);
    const c2 = chars.indexOf(cleaned[i + 1]);
    const c3 = i + 2 < len ? chars.indexOf(cleaned[i + 2]) : 0;
    const c4 = i + 3 < len ? chars.indexOf(cleaned[i + 3]) : 0;
    const triplet = (c1 << 18) | (c2 << 12) | (c3 << 6) | c4;

    if (p < byteLength) bytes[p++] = (triplet >> 16) & 255;
    if (p < byteLength) bytes[p++] = (triplet >> 8) & 255;
    if (p < byteLength) bytes[p++] = triplet & 255;
  }

  return bytes.buffer;
}

export async function uploadImageToBucket(
  localUri: string,
  storagePath: string
): Promise<string | null> {
  if (!supabase) {
    throw new Error('Supabase no está configurado en .env');
  }

  const { data: authData } = await supabase.auth.getUser();
  const userId = authData.user?.id;
  if (!userId) {
    throw new Error('Inicia sesión en Cuenta para subir imágenes a la nube.');
  }

  // Convierte cualquier formato (.jpg, .heic, etc.) a PNG estándar con base64 directo (100% compatible con Android/Hermes).
  const manipulated = await ImageManipulator.manipulateAsync(
    localUri,
    [{ resize: { width: 800 } }],
    {
      compress: 0.85,
      format: ImageManipulator.SaveFormat.PNG,
      base64: true
    }
  );

  if (!manipulated.base64) {
    throw new Error('No se pudo leer la imagen convertida.');
  }

  const arrayBuffer = base64ToArrayBuffer(manipulated.base64);
  const normalizedPath = storagePath.replace(/^\/+/, '').replace(/\.[a-z0-9]+$/i, '.png');
  const finalPath = normalizedPath.startsWith(`${userId}/`)
    ? normalizedPath
    : `${userId}/${normalizedPath}`;

  const { error } = await supabase.storage
    .from(FOOD_IMAGES_BUCKET)
    .upload(finalPath, arrayBuffer, {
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
