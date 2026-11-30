export type UserProfile = {
  titular: string;
  numeroServicio: string;
  direccionCompleta: string;
  referenciaVisual: string;
  telefonoContacto: string;
  perfilConfigurado: boolean;
};

// Perfil inicial vacío hasta que el usuario configure su perfil o se conecte la base de datos.
export const defaultUserProfile: UserProfile = {
  titular: '',
  numeroServicio: '',
  direccionCompleta: '',
  referenciaVisual: '',
  telefonoContacto: '',
  perfilConfigurado: false
};
