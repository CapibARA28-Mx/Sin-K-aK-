export type UserProfile = {
  titular: string;
  avatarUrl?: string;
  numeroServicio: string;
  direccionCompleta: string;
  referenciaVisual: string;
  telefonoContacto: string;
  perfilConfigurado: boolean;
};

// Perfil inicial vacío hasta que el usuario configure su perfil o se conecte la base de datos.
export const defaultUserProfile: UserProfile = {
  titular: '',
  avatarUrl: undefined,
  numeroServicio: '',
  direccionCompleta: '',
  referenciaVisual: '',
  telefonoContacto: '',
  perfilConfigurado: false
};

export function getMissingProfileFields(profile: UserProfile): string[] {
  const missing: string[] = [];
  if (!profile.titular.trim()) missing.push('Titular');
  if (!profile.numeroServicio.trim()) missing.push('Número de servicio (RPU)');
  if (!profile.direccionCompleta.trim()) missing.push('Dirección');
  return missing;
}
