import { supabase } from './supabase';

export type LumiTurn = { role: 'user' | 'assistant'; content: string };
export type LumiReply = { answer: string; source: 'model' | 'guide' };

export async function askLumi(question: string, history: LumiTurn[]): Promise<LumiReply> {
  const baseUrl = process.env.EXPO_PUBLIC_LUMI_API_URL?.trim().replace(/\/+$/, '');
  if (!baseUrl) throw new Error('Lumi aún no tiene un servidor configurado.');

  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Inicia sesión para usar Lumi.');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const response = await fetch(`${baseUrl}/api/lumi/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`
      },
      body: JSON.stringify({ question, history: history.slice(-8) }),
      signal: controller.signal
    });
    if (!response.ok) throw new Error('Lumi no pudo responder ahora.');
    const result: unknown = await response.json();
    if (!result || typeof result !== 'object') throw new Error('Respuesta inválida de Lumi.');
    const value = result as Record<string, unknown>;
    if (typeof value.answer !== 'string' || !value.answer.trim() ||
      (value.source !== 'model' && value.source !== 'guide')) {
      throw new Error('Respuesta inválida de Lumi.');
    }
    return { answer: value.answer.trim(), source: value.source };
  } finally {
    clearTimeout(timeout);
  }
}
