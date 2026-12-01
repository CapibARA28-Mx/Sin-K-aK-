import { useRef, useState } from 'react';
import type { ComponentRef, Dispatch, SetStateAction } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Alert, Keyboard, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Action, FeatureHeader, Panel, featureStyles } from '../../components/FeatureUI';
import { newId } from '../../state/PrototypeContext';
import { theme } from '../../theme';
import { askLumi } from '../../services/lumi';
import type { LumiTurn } from '../../services/lumi';
import type { ModuleId } from '../../types/module';
import { findGuide, guides } from './guides';
import type { Guide } from './guides';

export type Exchange = { id: string; question: string; answer: string; source: 'model' | 'guide' | 'unavailable'; guide?: Guide; note?: string };

export function AsistenteScreen({ onBack, onNavigate, exchanges, setExchanges }: {
  onBack: () => void;
  onNavigate: (id: ModuleId) => void;
  exchanges: Exchange[];
  setExchanges: Dispatch<SetStateAction<Exchange[]>>;
}) {
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState('');
  const busyRef = useRef(false);
  const historyRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const { height } = useWindowDimensions();

  async function ask(question: string) {
    const text = question.trim();
    if (!text || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setPendingQuestion(text);
    const guide = findGuide(text);
    setDraft('');
    Keyboard.dismiss();
    try {
      const history: LumiTurn[] = exchanges.slice(0, 4).reverse().flatMap(item => [
        { role: 'user' as const, content: item.question },
        { role: 'assistant' as const, content: item.answer }
      ]);
      const reply = await askLumi(text, history);
      setExchanges(current => [{ id: newId(), question: text, guide,
        answer: reply.answer, source: reply.source }, ...current]);
    } catch {
      setExchanges(current => [{ id: newId(), question: text, guide,
        answer: guide?.answer ?? 'Lumi necesita conexión con el servidor para responder esa pregunta. Puedes consultar las situaciones frecuentes o abrir el módulo correspondiente.',
        source: guide ? 'guide' : 'unavailable',
        note: guide ? 'Mostrando una guía guardada porque Lumi no está disponible.' : undefined
      }, ...current]);
    } finally {
      busyRef.current = false;
      setBusy(false);
      setPendingQuestion('');
    }
  }

  async function callEmergency() {
    try { await Linking.openURL('tel:911'); }
    catch { Alert.alert('No se pudo abrir el teléfono', 'Marca 911 desde la aplicación de llamadas.'); }
  }

  return <View>
    <FeatureHeader label="Orientación rápida" title="Lumi" description="Pregunta sobre preparación y acciones útiles durante un apagón." onBack={onBack} />

    <View style={styles.chat}>
      <View style={styles.chatHeader}>
        <Text style={styles.chatTitle}>Conversación</Text>
        {exchanges.length > 0 && <Pressable accessibilityRole="button" onPress={() => setExchanges([])} disabled={busy} style={styles.clear}>
          <Text style={styles.clearText}>Empezar de nuevo</Text>
        </Pressable>}
      </View>
      <ScrollView
        ref={historyRef}
        style={[styles.history, { height: Math.max(260, Math.min(380, height * 0.42)) }]}
        contentContainerStyle={styles.historyContent}
        nestedScrollEnabled
        onContentSizeChange={() => historyRef.current?.scrollToEnd({ animated: true })}
      >
        {exchanges.length === 0 && !pendingQuestion && <View style={styles.emptyChat}>
          <Text style={featureStyles.muted}>Escribe tu pregunta o elige una situación frecuente para empezar.</Text>
        </View>}
        {[...exchanges].reverse().map(exchange => <View key={exchange.id} style={styles.exchange}>
          <View style={styles.userBubble}><Text style={styles.userText}>{exchange.question}</Text></View>
          <View style={styles.answerBubble}>
            <Text style={styles.answerLabel}>{exchange.source === 'model' ? 'LUMI' : exchange.source === 'guide' ? 'GUÍA' : 'NO DISPONIBLE'}</Text>
            <Text style={styles.answerText}>{exchange.answer}</Text>
            {exchange.note && <Text style={featureStyles.muted}>{exchange.note}</Text>}
            {exchange.guide && <View style={styles.answerActions}>
              <Action label={exchange.guide.moduleLabel} variant="secondary" onPress={() => onNavigate(exchange.guide!.module)} />
              {exchange.guide.emergency && <Action label="Abrir llamada al 911" onPress={() => { void callEmergency(); }} />}
            </View>}
          </View>
        </View>)}
        {pendingQuestion && <View style={styles.exchange}>
          <View style={styles.userBubble}><Text style={styles.userText}>{pendingQuestion}</Text></View>
          <View style={styles.answerBubble}><Text style={styles.answerLabel}>LUMI</Text><Text style={styles.answerText}>Preparando respuesta…</Text></View>
        </View>}
      </ScrollView>
    </View>

    <View style={styles.composer}>
      <View style={styles.composerRow}>
        <TextInput
          accessibilityLabel="Escribe tu pregunta"
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={() => { void ask(draft); }}
          placeholder="Escribe a Lumi…"
          placeholderTextColor={theme.colors.textMuted}
          maxLength={240}
          returnKeyType="send"
          style={styles.input}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Enviar pregunta a Lumi"
          accessibilityState={{ disabled: !draft.trim() || busy }}
          disabled={!draft.trim() || busy}
          onPress={() => { void ask(draft); }}
          style={({ pressed }) => [styles.sendButton, (!draft.trim() || busy) && styles.sendDisabled, pressed && styles.sendPressed]}
        >
          <Ionicons name="send" size={22} color={theme.colors.surface} />
        </Pressable>
      </View>
      <Text style={featureStyles.muted}>No incluyas datos médicos personales en tu pregunta. Lumi no consulta tus fichas de salud.</Text>
    </View>

    <Panel title="Situaciones frecuentes">
      {guides.map(guide => <Pressable key={guide.id} accessibilityRole="button" onPress={() => { void ask(guide.question); }} disabled={busy} style={styles.suggestion}>
        <Text style={styles.suggestionText}>{guide.question}</Text>
        <Text style={styles.arrow}>→</Text>
      </Pressable>)}
    </Panel>

  </View>;
}

const styles = StyleSheet.create({
  chat: { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: theme.radius.md, marginBottom: theme.spacing.lg, overflow: 'hidden' },
  chatHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: theme.spacing.md, minHeight: 50, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  chatTitle: { color: theme.colors.text, fontSize: theme.typography.section, fontWeight: '700' },
  history: { backgroundColor: theme.colors.background },
  historyContent: { padding: theme.spacing.md, flexGrow: 1 },
  emptyChat: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.md },
  exchange: { marginBottom: theme.spacing.md },
  userBubble: { backgroundColor: theme.colors.navy, borderRadius: theme.radius.md, padding: theme.spacing.md, marginLeft: theme.spacing.lg, marginBottom: theme.spacing.sm },
  userText: { color: theme.colors.surface, fontSize: theme.typography.body, lineHeight: 21 },
  answerBubble: { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.md, padding: theme.spacing.md, marginRight: theme.spacing.lg },
  answerLabel: { color: theme.colors.navySelected, fontSize: theme.typography.caption, fontWeight: '700', letterSpacing: 0.5, marginBottom: theme.spacing.sm },
  answerText: { color: theme.colors.text, fontSize: theme.typography.body, lineHeight: 22 },
  answerActions: { marginTop: theme.spacing.md },
  suggestion: { flexDirection: 'row', alignItems: 'center', paddingVertical: theme.spacing.md, borderTopWidth: 1, borderTopColor: theme.colors.border },
  suggestionText: { color: theme.colors.text, fontSize: theme.typography.body, fontWeight: '600', flex: 1 },
  arrow: { color: theme.colors.navySelected, fontSize: 20, marginLeft: theme.spacing.sm },
  composer: { backgroundColor: theme.colors.surface, borderRadius: theme.radius.md, borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.md, marginBottom: theme.spacing.lg },
  composerRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  input: { flex: 1, backgroundColor: theme.colors.background, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 25, minHeight: 50, paddingHorizontal: theme.spacing.md, color: theme.colors.text, fontSize: theme.typography.body },
  sendButton: { width: 50, height: 50, borderRadius: 25, backgroundColor: theme.colors.navySelected, alignItems: 'center', justifyContent: 'center' },
  sendDisabled: { opacity: 0.45 },
  sendPressed: { opacity: 0.8 },
  clear: { padding: theme.spacing.sm },
  clearText: { color: theme.colors.navySelected, fontSize: theme.typography.caption, fontWeight: '700' }
});
