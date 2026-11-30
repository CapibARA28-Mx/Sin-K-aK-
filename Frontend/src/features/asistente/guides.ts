import type { ModuleId } from '../../types/module';

export type GuideId = 'apagón' | 'peligro' | 'salud' | 'comunicación';
export type Guide = {
  id: GuideId;
  question: string;
  answer: string;
  module: ModuleId;
  moduleLabel: string;
  emergency?: boolean;
};

export const guides: Guide[] = [
  {
    id: 'apagón',
    question: 'Se fue la luz, ¿qué hago?',
    answer: 'Usa una linterna y revisa si alguien del hogar necesita apoyo inmediato. Consulta tu plan de seguridad. Si solo es una falla del suministro en México, puedes reportarla a CFE al 071.',
    module: 'seguridad',
    moduleLabel: 'Abrir Seguridad'
  },
  {
    id: 'peligro',
    question: 'Veo chispas o un cable caído',
    answer: 'Aléjate y avisa a las demás personas. No toques cables ni equipos dañados. Si ves un cable caído, fuego o una persona en peligro, llama al 911 desde un lugar seguro.',
    module: 'seguridad',
    moduleLabel: 'Abrir Seguridad',
    emergency: true
  },
  {
    id: 'salud',
    question: 'Alguien usa un equipo médico eléctrico',
    answer: 'Consulta el plan acordado con su personal de salud y contacta a la persona de apoyo registrada. Si la persona está en riesgo, busca atención de emergencia. Esta guía no indica tratamientos ni ajustes del equipo.',
    module: 'salud',
    moduleLabel: 'Abrir Salud',
    emergency: true
  },
  {
    id: 'comunicación',
    question: 'Necesito avisar a mi familia',
    answer: 'Abre Comunicación, elige un contacto guardado en la aplicación y prepara un mensaje breve con tu situación y ubicación. Confirma el destinatario antes de enviarlo.',
    module: 'comunicacion',
    moduleLabel: 'Abrir Comunicación'
  }
];

export function findGuide(question: string): Guide | undefined {
  const text = question.toLocaleLowerCase('es-MX').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/chispa|humo|fuego|cable|quemad/.test(text)) return guides[1];
  if (/equipo medico|medicamento|salud|respirador|oxigeno/.test(text)) return guides[2];
  if (/familia|contacto|mensaje|avisar|whatsapp|sms|comunicar/.test(text)) return guides[3];
  if (/luz|apagon|electricidad|corriente|suministro/.test(text)) return guides[0];
  return undefined;
}
