import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  deleteImageFromBucket,
  extractFoodBucketPath,
  isSupabaseConfigured,
  supabase,
  uploadImageToBucket
} from '../lib/supabase';
import { defaultUserProfile, type UserProfile } from '../mocks/userProfile';
import {
  ensureSupabaseHomeProfile,
  resetSupabaseProfileCache
} from './supabaseSync';

const USER_PROFILE_STORAGE_KEY = '@sinkak/user-profile/v1';

export type AuthUserSummary = {
  id: string;
  email: string;
};

export type AuthActionResult = {
  ok: boolean;
  message: string;
  user?: AuthUserSummary | null;
};

export async function loadLocalUserProfile(): Promise<UserProfile> {
  try {
    const raw = await AsyncStorage.getItem(USER_PROFILE_STORAGE_KEY);
    if (!raw) return defaultUserProfile;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      titular: typeof parsed.titular === 'string' ? parsed.titular : '',
      avatarUrl: typeof parsed.avatarUrl === 'string' ? parsed.avatarUrl : undefined,
      numeroServicio: typeof parsed.numeroServicio === 'string' ? parsed.numeroServicio : '',
      direccionCompleta:
        typeof parsed.direccionCompleta === 'string' ? parsed.direccionCompleta : '',
      referenciaVisual:
        typeof parsed.referenciaVisual === 'string' ? parsed.referenciaVisual : '',
      telefonoContacto:
        typeof parsed.telefonoContacto === 'string' ? parsed.telefonoContacto : '',
      perfilConfigurado: Boolean(parsed.perfilConfigurado)
    };
  } catch {
    return defaultUserProfile;
  }
}

export async function saveLocalUserProfile(profile: UserProfile): Promise<void> {
  await AsyncStorage.setItem(USER_PROFILE_STORAGE_KEY, JSON.stringify(profile));
}

export async function getCurrentAuthUser(): Promise<AuthUserSummary | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const { data } = await supabase.auth.getUser();
    if (!data.user?.id || !data.user.email) return null;
    return { id: data.user.id, email: data.user.email };
  } catch {
    return null;
  }
}

export function subscribeAuthChanges(
  callback: (user: AuthUserSummary | null) => void
): () => void {
  if (!isSupabaseConfigured || !supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    const user = session?.user;
    if (user?.id && user.email) {
      callback({ id: user.id, email: user.email });
    } else {
      callback(null);
    }
  });
  return () => {
    data.subscription.unsubscribe();
  };
}

function formatAuthError(rawMessage: string): string {
  const lower = rawMessage.toLowerCase();
  if (lower.includes('already registered') || lower.includes('already exists')) {
    return 'Ya existe una cuenta registrada con este correo. Inicia sesión o restablece tu contraseña.';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Correo o contraseña incorrectos.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Tu correo aún no ha sido confirmado. Revisa tu bandeja de entrada o spam.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Demasiados intentos seguidos. Espera un momento e inténtalo de nuevo.';
  }
  return rawMessage;
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<AuthActionResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase no está configurado en este dispositivo.' };
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password
  });
  if (error) {
    return { ok: false, message: formatAuthError(error.message) };
  }
  const user =
    data.user?.id && data.user.email ? { id: data.user.id, email: data.user.email } : null;
  await resetSupabaseProfileCache();
  return { ok: true, message: 'Sesión iniciada correctamente.', user };
}

export async function signUpWithEmail(
  email: string,
  password: string
): Promise<AuthActionResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase no está configurado en este dispositivo.' };
  }
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password
  });
  if (error) {
    return { ok: false, message: formatAuthError(error.message) };
  }

  // En Supabase, si el correo ya existe con confirmación activa, identities viene vacío.
  if (Array.isArray(data.user?.identities) && data.user.identities.length === 0) {
    return {
      ok: false,
      message:
        'Ya existe una cuenta registrada con este correo. Inicia sesión o restablece tu contraseña.'
    };
  }

  const user =
    data.user?.id && data.user.email ? { id: data.user.id, email: data.user.email } : null;
  const needsConfirm = !data.session;
  return {
    ok: true,
    message: needsConfirm
      ? 'Cuenta creada. Revisa tu correo para confirmar tu cuenta y luego inicia sesión.'
      : 'Cuenta creada e iniciada correctamente.',
    user: needsConfirm ? null : user
  };
}

export async function requestPasswordReset(email: string): Promise<AuthActionResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase no está configurado en este dispositivo.' };
  }
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
  if (error) {
    return { ok: false, message: formatAuthError(error.message) };
  }
  return {
    ok: true,
    message:
      'Si el correo está registrado, enviamos un enlace para restablecer tu contraseña. Revisa tu bandeja de entrada o spam.'
  };
}

export async function signOutAccount(): Promise<AuthActionResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: true, message: 'Sesión cerrada.' };
  }
  const { error } = await supabase.auth.signOut();
  if (error) {
    return { ok: false, message: error.message };
  }
  await resetSupabaseProfileCache();
  return { ok: true, message: 'Sesión cerrada correctamente.' };
}

export async function uploadProfileAvatar(
  localUri: string,
  previousAvatarUrl?: string
): Promise<string> {
  // Ruta fija: <userId>/avatars/profile.png (upsert: true sobrescribe siempre el mismo archivo).
  const fixedPath = 'avatars/profile.png';
  const publicUrl = await uploadImageToBucket(localUri, fixedPath);
  if (!publicUrl) {
    throw new Error('No se recibió URL pública del avatar.');
  }

  // Si existía un avatar anterior con otro nombre distinto a avatars/profile.png, lo limpiamos.
  const prevPath = extractFoodBucketPath(previousAvatarUrl);
  const nextPath = extractFoodBucketPath(publicUrl);
  if (prevPath && nextPath && prevPath !== nextPath) {
    void deleteImageFromBucket(previousAvatarUrl);
  }

  // Cache-buster para que <Image /> refresque al instante aunque el archivo sobrescrito conserve la misma ruta.
  return `${publicUrl}?v=${Date.now()}`;
}

export async function syncUserProfileToSupabase(
  profile: UserProfile,
  authUser: AuthUserSummary | null
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  const profileId = await ensureSupabaseHomeProfile();
  if (!profileId) return false;

  try {
    const payload: Record<string, unknown> = {
      titular: profile.titular,
      avatar_url: profile.avatarUrl ?? null,
      numero_servicio_rpu: profile.numeroServicio,
      direccion_completa: profile.direccionCompleta,
      referencia_visual: profile.referenciaVisual,
      telefono_contacto: profile.telefonoContacto,
      perfil_configurado: profile.perfilConfigurado
    };

    if (authUser?.id) {
      payload.user_id = authUser.id;
    }

    const { error } = await supabase
      .from('home_profiles')
      .update(payload)
      .eq('id', profileId);

    return !error;
  } catch {
    return false;
  }
}

export async function loadRemoteProfileForUser(
  authUser: AuthUserSummary
): Promise<UserProfile | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const { data, error } = await supabase
      .from('home_profiles')
      .select(
        'titular, avatar_url, numero_servicio_rpu, direccion_completa, referencia_visual, telefono_contacto, perfil_configurado'
      )
      .eq('user_id', authUser.id)
      .maybeSingle();

    if (error || !data) return null;

    return {
      titular: String(data.titular ?? ''),
      avatarUrl: data.avatar_url ? String(data.avatar_url) : undefined,
      numeroServicio: String(data.numero_servicio_rpu ?? ''),
      direccionCompleta: String(data.direccion_completa ?? ''),
      referenciaVisual: String(data.referencia_visual ?? ''),
      telefonoContacto: String(data.telefono_contacto ?? ''),
      perfilConfigurado: Boolean(data.perfil_configurado)
    };
  } catch {
    return null;
  }
}
