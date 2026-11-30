import { useState } from 'react';
import { Alert, Keyboard, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Action, FeatureHeader, Panel, featureStyles } from '../../components/FeatureUI';
import { newId } from '../../state/PrototypeContext';
import { theme } from '../../theme';
import type { ModuleId } from '../../types/module';
import { findGuide, guides } from './guides';
import type { Guide } from './guides';

type Exchange = { id: string; question: string; answer: string; guide?: Guide };

export function AsistenteScreen({ onBack, onNavigate }: { onBack: () => void; onNavigate: (id: ModuleId) => void }) {
  const [draft, setDraft] = useState('');
  const [exchanges, setExchanges] = useState<Exchange[]>([]);

  function ask(question: string) {
    const text = question.trim();
    if (!text) return;
    const guide = findGuide(text);
    setExchanges(current => [{
      id: newId(),
      question: text,
      guide,
      answer: guide?.answer ?? 'Todavía no tengo una guía revisada para esa pregunta. Puedes elegir una de las situaciones de abajo o entrar al módulo correspondiente desde el inicio.'
    }, ...current]);
    setDraft('');
    Keyboard.dismiss();
  }

  async function callEmergency() {
    try { await Linking.openURL('tel:911'); }
    catch { Alert.alert('No se pudo abrir el teléfono', 'Marca 911 desde la aplicación de llamadas.'); }
  }

  return <View>
    <FeatureHeader label="Orientación rápida" title="Asistente" description="Consulta pasos breves para situaciones comunes durante un apagón." onBack={onBack} />

    <View style={styles.composer}>
      <Text style={styles.inputLabel}>Tu pregunta</Text>
      <TextInput
        accessibilityLabel="Escribe tu pregunta"
        value={draft}
        onChangeText={setDraft}
        onSubmitEditing={() => ask(draft)}
        placeholder="Ej. ¿Qué hago si se fue la luz?"
        placeholderTextColor={theme.colors.textMuted}
        maxLength={240}
        returnKeyType="send"
        style={styles.input}
      />
      <Action label="Consultar guía" onPress={() => ask(draft)} disabled={!draft.trim()} />
      {exchanges.length > 0 && <Pressable accessibilityRole="button" onPress={() => setExchanges([])} style={styles.clear}>
        <Text style={styles.clearText}>Empezar de nuevo</Text>
      </Pressable>}
    </View>

    {exchanges.length === 0 && <Panel title="¿En qué te ayudo?">
      <Text style={featureStyles.muted}>Elige una situación o escribe tu pregunta.</Text>
    </Panel>}

    {exchanges.map(exchange => <View key={exchange.id} style={styles.exchange}>
      <View style={styles.userBubble}><Text style={styles.userText}>{exchange.question}</Text></View>
      <View style={styles.answerBubble}>
        <Text style={styles.answerLabel}>GUÍA</Text>
        <Text style={styles.answerText}>{exchange.answer}</Text>
        {exchange.guide && <View style={styles.answerActions}>
          <Action label={exchange.guide.moduleLabel} variant="secondary" onPress={() => onNavigate(exchange.guide!.module)} />
          {exchange.guide.emergency && <Action label="Abrir llamada al 911" onPress={() => { void callEmergency(); }} />}
        </View>}
      </View>
    </View>)}

    <Panel title="Situaciones frecuentes">
      {guides.map(guide => <Pressable key={guide.id} accessibilityRole="button" onPress={() => ask(guide.question)} style={styles.suggestion}>
        <Text style={styles.suggestionText}>{guide.question}</Text>
        <Text style={styles.arrow}>→</Text>
      </Pressable>)}
    </Panel>

  </View>;
}

const styles = StyleSheet.create({
  exchange: { marginBottom: theme.spacing.lg },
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
  inputLabel: { color: theme.colors.text, fontSize: theme.typography.body, fontWeight: '700', marginBottom: theme.spacing.sm },
  input: { backgroundColor: theme.colors.background, borderColor: theme.colors.border, borderWidth: 1, borderRadius: theme.radius.sm, minHeight: 48, paddingHorizontal: theme.spacing.md, color: theme.colors.text, fontSize: theme.typography.body, marginBottom: theme.spacing.md },
  clear: { alignSelf: 'center', padding: theme.spacing.sm },
  clearText: { color: theme.colors.navySelected, fontSize: theme.typography.body, fontWeight: '700' }
});
