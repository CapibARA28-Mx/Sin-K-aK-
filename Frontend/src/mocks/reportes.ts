import {
  formatDateDDMMYYYY,
  formatOutageDurationText,
  formatTimeHHMM
} from '../utils/outageTimer';
import { defaultUserProfile, type UserProfile } from './userProfile';

export const CFE_OFFICIAL_PHONE = '071';
export const CFE_OFFICIAL_EMAIL = 'CFEContigoBuzon@cfe.mx';
export const CFE_PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=mx.com.cfe.cfecontigo';

export type OutageReportForm = {
  numeroServicio: string;
  titular: string;
  ubicacion: string;
  referenciaVisual: string;
  telefonoContacto: string;
  fecha: string;
  horaInicio: string;
  duracionEstimada: string;
  descripcionFalla: string;
  observaciones: string;
};

export type CfeChannel = {
  id: string;
  title: string;
  detail: string;
  description: string;
};

export type CallScriptStep = {
  step: number;
  prompt: string;
  sayLabel: string;
  value: string;
  tip?: string;
};

export const quickFailurePresets: string[] = [
  'Sin luz en toda la vivienda',
  'Apagón en toda la colonia',
  'Variaciones de voltaje / bajones',
  'Transformador o cable dañado'
];

export const cfePreCheckItems: string[] = [
  'Verifica que tu interruptor principal (pastilla) esté encendido y los fusibles en buen estado.',
  'Confirma si vecinos cercanos también están sin luz para indicarlo en la falla.',
  'Recuerda: la atención de fallas de CFE es gratuita y deben entregarte un número de folio.'
];

export const cfeOfficialChannels: CfeChannel[] = [
  {
    id: '071',
    title: 'Línea telefónica CFE',
    detail: 'Marca 071 (gratis, 24/7)',
    description: 'Usa el Modo Llamada para tener cada dato listo según te lo pida el operador.'
  },
  {
    id: 'app',
    title: 'App CFE Contigo',
    detail: 'Android / iOS oficial',
    description: 'Usa el Modo App para copiar y pegar los datos limpios sin texto extra.'
  },
  {
    id: 'web',
    title: 'Portal y atención digital',
    detail: 'cfe.mx · @CFE_Contigo',
    description: 'Útil cuando cuentas con datos móviles para enviar el texto limpio.'
  }
];

export const cfeDisclaimer =
  'Sin K’ak’ organiza tu información para facilitar el reporte. No envía reportes automáticamente ni depende de una integración directa con los sistemas internos de CFE.';

export function createInitialReportForm(
  profile: UserProfile = defaultUserProfile,
  outageStartedAt: Date | null = null,
  elapsedSeconds = 0
): OutageReportForm {
  const referenceDate = outageStartedAt ?? new Date();
  const fecha = formatDateDDMMYYYY(referenceDate);
  const horaInicio = formatTimeHHMM(referenceDate);

  return {
    numeroServicio: profile.numeroServicio,
    titular: profile.titular,
    ubicacion: profile.direccionCompleta,
    referenciaVisual: profile.referenciaVisual,
    telefonoContacto: profile.telefonoContacto,
    fecha,
    horaInicio,
    duracionEstimada: outageStartedAt ? formatOutageDurationText(elapsedSeconds) : '',
    descripcionFalla: '',
    observaciones: ''
  };
}

export function isReportReady(form: OutageReportForm): boolean {
  return Boolean(
    form.numeroServicio.trim() &&
      form.ubicacion.trim() &&
      form.fecha.trim() &&
      form.horaInicio.trim() &&
      form.descripcionFalla.trim()
  );
}

// Texto limpio SIN indicaciones previas ni posteriores, listo para pegar en la app o chat.
export function buildCleanAppReportText(form: OutageReportForm): string {
  const lines: string[] = [];

  if (form.numeroServicio.trim()) lines.push(`Número de servicio (RPU): ${form.numeroServicio.trim()}`);
  if (form.titular.trim()) lines.push(`Titular: ${form.titular.trim()}`);
  if (form.ubicacion.trim()) lines.push(`Dirección: ${form.ubicacion.trim()}`);
  if (form.referenciaVisual.trim()) lines.push(`Referencia: ${form.referenciaVisual.trim()}`);
  if (form.telefonoContacto.trim()) lines.push(`Teléfono: ${form.telefonoContacto.trim()}`);
  if (form.fecha.trim()) lines.push(`Fecha: ${form.fecha.trim()}`);
  if (form.horaInicio.trim()) lines.push(`Hora de inicio: ${form.horaInicio.trim()}`);
  if (form.duracionEstimada.trim()) lines.push(`Duración estimada: ${form.duracionEstimada.trim()}`);
  if (form.descripcionFalla.trim()) lines.push(`Falla: ${form.descripcionFalla.trim()}`);
  if (form.observaciones.trim()) lines.push(`Observaciones: ${form.observaciones.trim()}`);

  return lines.join('\n');
}

export function buildCallScriptSteps(form: OutageReportForm): CallScriptStep[] {
  const safe = (value: string, fallback: string) => value.trim() || fallback;
  const fallaDetails = [
    safe(form.descripcionFalla, 'Sin energía eléctrica (por especificar)'),
    `Inicio: ${safe(form.fecha, 'Hoy')} a las ${safe(form.horaInicio, 'hora por definir')}`,
    form.duracionEstimada.trim() ? `Tiempo sin luz: ${form.duracionEstimada.trim()}` : '',
    form.observaciones.trim() ? `Observaciones: ${form.observaciones.trim()}` : ''
  ]
    .filter(Boolean)
    .join('\n');

  return [
    {
      step: 1,
      prompt: 'Al marcar 071 te pedirán tu Número de Servicio (RPU de 12 dígitos):',
      sayLabel: 'DICTA ESTE RPU',
      value: safe(form.numeroServicio, 'Por definir (revisa la esquina superior derecha de tu recibo)'),
      tip: 'Si el sistema automatizado pide dictarlo o marcarlo, léelo dígito por dígito.'
    },
    {
      step: 2,
      prompt: 'Te pedirán confirmar tu dirección y una referencia visual:',
      sayLabel: 'DOMICILIO Y REFERENCIA',
      value: `${safe(form.ubicacion, 'Dirección por definir')}\nReferencia: ${safe(form.referenciaVisual, 'Sin referencia registrada')}`
    },
    {
      step: 3,
      prompt: 'Te preguntarán qué falla presentas y desde qué hora:',
      sayLabel: 'DETALLE DE LA FALLA',
      value: fallaDetails
    },
    {
      step: 4,
      prompt: 'Te solicitarán un teléfono de contacto y nombre del titular:',
      sayLabel: 'CONTACTO',
      value: `Teléfono: ${safe(form.telefonoContacto, 'Por definir')}\nTitular: ${safe(form.titular, 'Por definir')}`
    },
    {
      step: 5,
      prompt: 'Antes de colgar la llamada:',
      sayLabel: 'PIDE TU NÚMERO DE FOLIO',
      value: '“¿Me podría proporcionar mi número de folio para dar seguimiento al reporte?”',
      tip: 'Anota el folio; sirve para consultar avances en el 071 o en la app CFE Contigo.'
    }
  ];
}
