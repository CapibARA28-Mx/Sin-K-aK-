export type UserProfile = {
  titular: string;
  numeroServicio: string;
  direccionCompleta: string;
  referenciaVisual: string;
  telefonoContacto: string;
  perfilConfigurado: boolean;
};

// Perfil base temporal mientras se conecta el módulo de Perfil y la base de datos.
export const defaultUserProfile: UserProfile = {
  titular: 'Perfil familiar del hogar',
  numeroServicio: '123456789012',
  direccionCompleta: 'Calle Reforma #120, entre Juárez e Hidalgo, Col. Centro, C.P. 97000',
  referenciaVisual: 'Casa fachada blanca con portón gris',
  telefonoContacto: '999 000 0000',
  perfilConfigurado: false
};
