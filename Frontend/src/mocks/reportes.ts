export type OutageReportForm = {
  ubicacion: string;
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

export const quickFailurePresets: string[] = [
  'Sin luz en toda la vivienda',
  'Apagón en toda la colonia',
  'Variaciones de voltaje / bajones',
  'Transformador o cable dañado'
];

export const cfeOfficialChannels: CfeChannel[] = [
  {
    id: '071',
    title: 'Línea telefónica CFE',
    detail: 'Marca 071 (disponible 24/7)',
    description: 'Ten a la mano tu resumen y, si es posible, tu número de servicio del recibo.'
  },
  {
    id: 'app',
    title: 'App CFE Contigo',
    detail: 'Android / iOS oficial',
    description: 'Permite levantar reportes de falla y consultar el número de seguimiento.'
  },
  {
    id: 'web',
    title: 'Portal y atención digital',
    detail: 'cfe.mx · @CFE_Contigo',
    description: 'Útil cuando cuentas con datos móviles para enviar el resumen estructurado.'
  }
];

export const cfeDisclaimer =
  'Sin K’ak’ organiza tu información para facilitar el reporte. No envía reportes automáticamente ni depende de una integración directa con los sistemas internos de CFE.';

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

export function createInitialReportForm(): OutageReportForm {
  const now = new Date();
  const fecha = `${padTwo(now.getDate())}/${padTwo(now.getMonth() + 1)}/${now.getFullYear()}`;
  const horaInicio = `${padTwo(now.getHours())}:${padTwo(now.getMinutes())}`;

  return {
    ubicacion: '',
    fecha,
    horaInicio,
    duracionEstimada: '',
    descripcionFalla: '',
    observaciones: ''
  };
}

export function isReportReady(form: OutageReportForm): boolean {
  return Boolean(
    form.ubicacion.trim() &&
      form.fecha.trim() &&
      form.horaInicio.trim() &&
      form.descripcionFalla.trim()
  );
}

export function buildCfeReportSummary(form: OutageReportForm): string {
  const safe = (value: string, fallback: string) => value.trim() || fallback;

  return [
    'REPORTE DE INTERRUPCIÓN ELÉCTRICA (CFE)',
    '----------------------------------------',
    `Ubicación: ${safe(form.ubicacion, 'Por definir')}`,
    `Fecha: ${safe(form.fecha, 'Por definir')}`,
    `Hora de inicio: ${safe(form.horaInicio, 'Por definir')}`,
    `Duración estimada: ${safe(form.duracionEstimada, 'En curso / sin estimación')}`,
    `Descripción de la falla: ${safe(form.descripcionFalla, 'Por definir')}`,
    `Observaciones: ${safe(form.observaciones, 'Sin observaciones adicionales')}`,
    '----------------------------------------',
    'Resumen preparado con Sin K’ak’ para reportar mediante canales oficiales de CFE.'
  ].join('\n');
}
