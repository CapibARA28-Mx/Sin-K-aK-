import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !key) {
  throw new Error('Configura EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY en Frontend/.env');
}

// Android SecureStore rechaza o trunca valores mayores a 2048 bytes (frecuente con JWT de Supabase).
// Usamos SecureStore cuando cabe y caemos de forma segura a AsyncStorage si es grande o falla.
const SECURE_STORE_LIMIT = 2000;

const safeAuthStorage = {
  getItem: async (keyName: string): Promise<string | null> => {
    try {
      const secureValue = await SecureStore.getItemAsync(keyName);
      if (secureValue !== null) return secureValue;
    } catch {
      // Fallback a AsyncStorage si SecureStore no está disponible
    }
    try {
      return await AsyncStorage.getItem(keyName);
    } catch {
      return null;
    }
  },
  setItem: async (keyName: string, value: string): Promise<void> => {
    if (value.length <= SECURE_STORE_LIMIT) {
      try {
        await SecureStore.setItemAsync(keyName, value);
        await AsyncStorage.removeItem(keyName).catch(() => {});
        return;
      } catch {
        // Fallback a AsyncStorage si SecureStore falla
      }
    } else {
      await SecureStore.deleteItemAsync(keyName).catch(() => {});
    }
    try {
      await AsyncStorage.setItem(keyName, value);
    } catch {
      // Ignorar fallo de persistencia para no bloquear la UI
    }
  },
  removeItem: async (keyName: string): Promise<void> => {
    await Promise.all([
      SecureStore.deleteItemAsync(keyName).catch(() => {}),
      AsyncStorage.removeItem(keyName).catch(() => {})
    ]);
  }
};

export const supabase = createClient(url, key, {
  auth: {
    storage: safeAuthStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false
  }
});

AppState.addEventListener('change', state => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
