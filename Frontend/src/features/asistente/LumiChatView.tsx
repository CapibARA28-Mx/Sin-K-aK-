import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import type { ComponentRef, Dispatch, SetStateAction } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View
} from 'react-native';
import { askLumi, type LumiTurn } from '../../services/lumi';
import { newId } from '../../state/PrototypeContext';
import { theme } from '../../theme';
import type { ModuleId } from '../../types/module';
import { findGuide, guides, type Guide } from './guides';

export type Exchange = {
  id: string;
  question: string;
  answer: string;
  source: 'model' | 'guide' | 'unavailable';
  guide?: Guide;
  note?: string;
};

const MAX_MESSAGES_PER_WINDOW = 6;
const RATE_WINDOW_MS = 5 * 60 * 1000;
const GUIDE_COOLDOWN_MS = 3000;
const MAX_QUESTION_CHARS = 240;

function formatResetClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

type Props = {
  onNavigate: (id: ModuleId) => void;
  exchanges: Exchange[];
  setExchanges: Dispatch<SetStateAction<Exchange[]>>;
  inModal?: boolean;
};

export function LumiChatView({
  onNavigate,
  exchanges,
  setExchanges,
  inModal = false
}: Props) {
  const [draft, setDraft] = useState('');
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState('');
  const [thinkingDots, setThinkingDots] = useState(1);
  const [sentTimestamps, setSentTimestamps] = useState<number[]>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [guideCoolingDown, setGuideCoolingDown] = useState(false);

  const busyRef = useRef(false);
  const lastGuideAtRef = useRef(0);
  const guideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const historyRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const { height } = useWindowDimensions();

  useEffect(() => {
    return () => {
      if (guideTimerRef.current) clearTimeout(guideTimerRef.current);
    };
  }, []);

  // Oculta las preguntas frecuentes automáticamente cuando el usuario cierra el teclado en Android/iOS.
  useEffect(() => {
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setSuggestionsOpen(false);
      inputRef.current?.blur();
    });
    return () => hideSub.remove();
  }, []);

  // Anima los puntos de "Lumi está pensando..." mientras responde.
  useEffect(() => {
    if (!busy) {
      setThinkingDots(1);
      return;
    }
    const timer = setInterval(() => {
      setThinkingDots(prev => (prev % 3) + 1);
    }, 450);
    return () => clearInterval(timer);
  }, [busy]);

  // Refresca el reloj para actualizar el timer de 5 minutos desde el primer mensaje.
  useEffect(() => {
    if (sentTimestamps.length === 0) return;
    const timer = setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      setSentTimestamps(prev => prev.filter(ts => current - ts < RATE_WINDOW_MS));
    }, 1000);
    return () => clearInterval(timer);
  }, [sentTimestamps.length]);

  const recentTimestamps = sentTimestamps.filter(ts => nowMs - ts < RATE_WINDOW_MS);
  const remainingMessages = Math.max(0, MAX_MESSAGES_PER_WINDOW - recentTimestamps.length);
  const isRateLimited = remainingMessages === 0;
  const resetRemainingSeconds =
    recentTimestamps.length > 0
      ? Math.max(1, Math.ceil((RATE_WINDOW_MS - (nowMs - recentTimestamps[0])) / 1000))
      : 0;
  const resetClockLabel = formatResetClock(resetRemainingSeconds);

  // Preguntas frecuentes visibles cuando el usuario toca o escribe en el campo del chat.
  const normalizedDraft = draft.trim().toLowerCase();
  const showSuggestions = suggestionsOpen && !busy;
  const filteredGuides = normalizedDraft
    ? guides.filter(
        g =>
          g.question.toLowerCase().includes(normalizedDraft) ||
          g.answer.toLowerCase().includes(normalizedDraft) ||
          g.moduleLabel.toLowerCase().includes(normalizedDraft)
      )
    : guides;
  const visibleSuggestions = filteredGuides.length > 0 ? filteredGuides : guides;

  function answerFromPreloadedGuide(guide: Guide) {
    if (busyRef.current) return;
    const now = Date.now();
    if (now - lastGuideAtRef.current < GUIDE_COOLDOWN_MS) return;

    lastGuideAtRef.current = now;
    setGuideCoolingDown(true);
    if (guideTimerRef.current) clearTimeout(guideTimerRef.current);
    guideTimerRef.current = setTimeout(() => {
      setGuideCoolingDown(false);
    }, GUIDE_COOLDOWN_MS);

    setDraft('');
    setSuggestionsOpen(false);
    Keyboard.dismiss();
    setExchanges(current => [
      {
        id: newId(),
        question: guide.question,
        guide,
        answer: guide.answer,
        source: 'guide'
      },
      ...current
    ]);
  }

  async function ask(question: string) {
    const text = question.trim();
    if (!text || busyRef.current) return;

    const currentNow = Date.now();
    const activeWindow = sentTimestamps.filter(ts => currentNow - ts < RATE_WINDOW_MS);
    if (activeWindow.length >= MAX_MESSAGES_PER_WINDOW) {
      const waitSeconds = Math.max(
        1,
        Math.ceil((RATE_WINDOW_MS - (currentNow - activeWindow[0])) / 1000)
      );
      setNowMs(currentNow);
      setDraft('');
      setSuggestionsOpen(false);
      Keyboard.dismiss();
      setExchanges(current => [
        {
          id: newId(),
          question: text,
          answer: `Ya no tienes preguntas disponibles por ahora. Espera ${formatResetClock(waitSeconds)} para volver a preguntarle a Lumi. Mientras tanto, puedes usar las preguntas frecuentes sin límite.`,
          source: 'unavailable'
        },
        ...current
      ]);
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setPendingQuestion(text);
    setSentTimestamps([...activeWindow, currentNow]);
    setNowMs(currentNow);

    const guide = findGuide(text);
    setDraft('');
    setSuggestionsOpen(false);
    Keyboard.dismiss();

    try {
      const history: LumiTurn[] = exchanges
        .slice(0, 4)
        .reverse()
        .flatMap(item => [
          { role: 'user' as const, content: item.question },
          { role: 'assistant' as const, content: item.answer }
        ]);
      const reply = await askLumi(text, history);
      setExchanges(current => [
        {
          id: newId(),
          question: text,
          guide,
          answer: reply.answer,
          source: reply.source
        },
        ...current
      ]);
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      const isLimitError = message.includes('429') || message.toLowerCase().includes('espera');
      setExchanges(current => [
        {
          id: newId(),
          question: text,
          guide,
          answer: isLimitError
            ? 'Alcanzaste el límite temporal de preguntas. Espera unos segundos antes de enviar otra.'
            : guide?.answer ??
              'Lumi necesita conexión con el servidor para responder esa pregunta. Puedes consultar las preguntas frecuentes o abrir el módulo correspondiente.',
          source: isLimitError ? 'unavailable' : guide ? 'guide' : 'unavailable',
          note:
            !isLimitError && guide
              ? 'Mostrando una guía guardada porque Lumi no está disponible ahora.'
              : undefined
        },
        ...current
      ]);
    } finally {
      busyRef.current = false;
      setBusy(false);
      setPendingQuestion('');
    }
  }

  async function callEmergency() {
    try {
      await Linking.openURL('tel:911');
    } catch {
      Alert.alert('No se pudo abrir el teléfono', 'Marca 911 desde la aplicación de llamadas.');
    }
  }

  const historyHeight = inModal
    ? Math.max(250, Math.min(420, height * 0.46))
    : Math.max(280, Math.min(420, height * 0.45));

  const canSend = Boolean(draft.trim()) && !busy;

  const subtitleText = busy
    ? `Lumi está pensando${'.'.repeat(thinkingDots)}`
    : `${remainingMessages} mensajes disponibles`;

  return (
    <View style={styles.container}>
      <View style={styles.chatHeader}>
        <View style={styles.headerLeft}>
          <View style={styles.lumiBadge}>
            <Text style={styles.lumiBadgeText}>✦</Text>
          </View>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.chatTitle}>Conversación con Lumi</Text>
            <Text style={styles.chatSubtitle} numberOfLines={1}>
              {subtitleText}
            </Text>
          </View>
        </View>
        {exchanges.length > 0 && (
          <Pressable
            accessibilityRole="button"
            onPress={() => setExchanges([])}
            disabled={busy}
            style={styles.clearBtn}
          >
            <Text style={styles.clearText}>Limpiar</Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        ref={historyRef}
        style={[styles.history, { height: historyHeight }]}
        contentContainerStyle={styles.historyContent}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => historyRef.current?.scrollToEnd({ animated: true })}
      >
        {exchanges.length === 0 && !pendingQuestion && (
          <View style={styles.emptyChat}>
            <Ionicons name="sparkles-outline" size={28} color={theme.colors.warning} />
            <Text style={styles.emptyTitle}>¿En qué te ayudo hoy?</Text>
            <Text style={styles.emptySubtitle}>
              Toca el campo de texto abajo para escribir tu pregunta o ver las preguntas frecuentes.
            </Text>
          </View>
        )}

        {[...exchanges].reverse().map(exchange => (
          <View key={exchange.id} style={styles.exchange}>
            <View style={styles.userBubble}>
              <Text style={styles.userText}>{exchange.question}</Text>
            </View>
            <View style={styles.answerBubble}>
              <Text style={styles.answerLabel}>
                {exchange.source === 'model'
                  ? '✦ LUMI IA'
                  : exchange.source === 'guide'
                    ? 'GUÍA REVISADA'
                    : 'AVISO'}
              </Text>
              <Text style={styles.answerText}>{exchange.answer}</Text>
              {exchange.note && <Text style={styles.noteText}>{exchange.note}</Text>}
              {exchange.guide && (
                <View style={styles.answerActions}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => onNavigate(exchange.guide!.module)}
                    style={styles.moduleBtn}
                  >
                    <Text style={styles.moduleBtnText}>{exchange.guide.moduleLabel} →</Text>
                  </Pressable>
                  {exchange.guide.emergency && (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        void callEmergency();
                      }}
                      style={styles.emergencyBtn}
                    >
                      <Text style={styles.emergencyBtnText}>Llamar al 911</Text>
                    </Pressable>
                  )}
                </View>
              )}
            </View>
          </View>
        ))}

        {pendingQuestion !== '' && (
          <View style={styles.exchange}>
            <View style={styles.userBubble}>
              <Text style={styles.userText}>{pendingQuestion}</Text>
            </View>
            <View style={[styles.answerBubble, styles.thinkingBubble]}>
              <Text style={styles.answerLabel}>✦ LUMI</Text>
              <View style={styles.thinkingRow}>
                <ActivityIndicator size="small" color={theme.colors.warning} />
                <Text style={styles.thinkingText}>
                  Lumi está pensando y completando tu respuesta{'.'.repeat(thinkingDots)}
                </Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {showSuggestions && (
        <View style={styles.suggestionsBox}>
          <View style={styles.suggestionsHeader}>
            <Text style={styles.suggestionsLabel}>
              {normalizedDraft ? 'PREGUNTAS SUGERIDAS' : 'PREGUNTAS FRECUENTES'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ocultar preguntas frecuentes"
              onPress={() => {
                setSuggestionsOpen(false);
              }}
              style={styles.hideSuggestionsBtn}
            >
              <Text style={styles.hideSuggestionsText}>Ocultar</Text>
            </Pressable>
          </View>
          <ScrollView
            style={styles.suggestionsScroll}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
          >
            {visibleSuggestions.map(guide => (
              <Pressable
                key={guide.id}
                accessibilityRole="button"
                disabled={guideCoolingDown}
                onPress={() => answerFromPreloadedGuide(guide)}
                style={({ pressed }) => [
                  styles.suggestionItem,
                  guideCoolingDown && styles.sendDisabled,
                  pressed && !guideCoolingDown && styles.pressed
                ]}
              >
                <Text style={styles.suggestionText} numberOfLines={2}>
                  {guide.question}
                </Text>
                <Ionicons name="arrow-up-circle-outline" size={18} color={theme.colors.warning} />
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={styles.composer}>
        <View style={styles.composerRow}>
          <TextInput
            ref={inputRef}
            accessibilityLabel="Escribe tu pregunta a Lumi"
            value={draft}
            onChangeText={value => {
              setDraft(value);
              if (!suggestionsOpen) setSuggestionsOpen(true);
            }}
            onFocus={() => setSuggestionsOpen(true)}
            onPressIn={() => setSuggestionsOpen(true)}
            onBlur={() => setSuggestionsOpen(false)}
            onSubmitEditing={() => {
              if (canSend) void ask(draft);
            }}
            editable={!busy}
            placeholder={
              busy
                ? 'Esperando respuesta de Lumi…'
                : isRateLimited
                  ? `Disponible en ${resetClockLabel}…`
                  : 'Escribe tu pregunta a Lumi…'
            }
            placeholderTextColor={theme.colors.textMuted}
            maxLength={MAX_QUESTION_CHARS}
            returnKeyType="send"
            style={styles.input}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Enviar pregunta a Lumi"
            accessibilityState={{ disabled: !canSend }}
            disabled={!canSend}
            onPress={() => {
              void ask(draft);
            }}
            style={({ pressed }) => [
              styles.sendButton,
              !canSend && styles.sendDisabled,
              pressed && canSend && styles.sendPressed
            ]}
          >
            {busy ? (
              <ActivityIndicator size="small" color={theme.colors.navy} />
            ) : (
              <Ionicons name="send" size={20} color={theme.colors.navy} />
            )}
          </Pressable>
        </View>

        <View style={styles.footerMeta}>
          <Text style={styles.privacyHint}>
            No incluyas datos médicos personales.
          </Text>
          <Text style={styles.charCount}>
            {draft.length}/{MAX_QUESTION_CHARS}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.navy,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.navyBorder,
    overflow: 'hidden'
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 4,
    backgroundColor: theme.colors.navyMuted,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.navyBorder
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: theme.spacing.sm
  },
  headerTitleWrap: {
    flex: 1
  },
  lumiBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: theme.colors.navySelected,
    borderWidth: 1,
    borderColor: theme.colors.warning,
    alignItems: 'center',
    justifyContent: 'center'
  },
  lumiBadgeText: {
    color: theme.colors.warning,
    fontSize: 16
  },
  chatTitle: {
    color: theme.colors.surface,
    fontSize: theme.typography.body + 1,
    fontWeight: '700'
  },
  chatSubtitle: {
    color: theme.colors.lavenderStrong,
    fontSize: theme.typography.caption,
    marginTop: 1
  },
  clearBtn: {
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.navyCard,
    borderWidth: 1,
    borderColor: theme.colors.navyBorder
  },
  clearText: {
    color: theme.colors.lavenderStrong,
    fontSize: theme.typography.caption,
    fontWeight: '700'
  },
  history: {
    backgroundColor: '#0B172C'
  },
  historyContent: {
    padding: theme.spacing.md,
    flexGrow: 1
  },
  emptyChat: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.lg,
    gap: theme.spacing.xs
  },
  emptyTitle: {
    color: theme.colors.surface,
    fontSize: theme.typography.section,
    fontWeight: '700',
    marginTop: theme.spacing.xs
  },
  emptySubtitle: {
    color: theme.colors.lavenderStrong,
    fontSize: theme.typography.body - 1,
    textAlign: 'center',
    lineHeight: 20
  },
  exchange: {
    marginBottom: theme.spacing.md
  },
  userBubble: {
    backgroundColor: theme.colors.navySelected,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginLeft: theme.spacing.xl,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: '#3A4A82'
  },
  userText: {
    color: theme.colors.surface,
    fontSize: theme.typography.body,
    lineHeight: 21
  },
  answerBubble: {
    backgroundColor: theme.colors.navyCard,
    borderWidth: 1,
    borderColor: theme.colors.navyBorder,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginRight: theme.spacing.lg
  },
  thinkingBubble: {
    borderColor: theme.colors.warning
  },
  answerLabel: {
    color: theme.colors.warning,
    fontSize: theme.typography.caption - 1,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: theme.spacing.xs + 2
  },
  answerText: {
    color: theme.colors.surface,
    fontSize: theme.typography.body,
    lineHeight: 22
  },
  noteText: {
    color: theme.colors.lavenderStrong,
    fontSize: theme.typography.caption,
    marginTop: theme.spacing.xs + 2
  },
  thinkingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm
  },
  thinkingText: {
    flex: 1,
    color: theme.colors.lavender,
    fontSize: theme.typography.body - 1,
    fontStyle: 'italic'
  },
  answerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md
  },
  moduleBtn: {
    backgroundColor: theme.colors.warning,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.sm
  },
  moduleBtnText: {
    color: theme.colors.navy,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  emergencyBtn: {
    backgroundColor: theme.colors.priorityHigh,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.sm
  },
  emergencyBtnText: {
    color: theme.colors.surface,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  suggestionsBox: {
    backgroundColor: theme.colors.navyMuted,
    borderTopWidth: 1,
    borderTopColor: theme.colors.navyBorder,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm
  },
  suggestionsScroll: {
    maxHeight: 190
  },
  suggestionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xs
  },
  suggestionsLabel: {
    color: theme.colors.warning,
    fontSize: theme.typography.caption - 1,
    fontWeight: '700',
    letterSpacing: 0.8
  },
  hideSuggestionsBtn: {
    paddingHorizontal: theme.spacing.xs + 2,
    paddingVertical: 2
  },
  hideSuggestionsText: {
    color: theme.colors.lavenderStrong,
    fontSize: theme.typography.caption - 1,
    fontWeight: '700'
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.xs + 4,
    borderTopWidth: 1,
    borderTopColor: theme.colors.navyBorder,
    gap: theme.spacing.sm
  },
  suggestionText: {
    flex: 1,
    color: theme.colors.surface,
    fontSize: theme.typography.caption + 1,
    fontWeight: '600'
  },
  pressed: {
    opacity: 0.78
  },
  composer: {
    backgroundColor: theme.colors.navy,
    borderTopWidth: 1,
    borderTopColor: theme.colors.navyBorder,
    padding: theme.spacing.md
  },
  limitBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs + 2,
    backgroundColor: theme.colors.navyCard,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.warning,
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: theme.spacing.xs + 2,
    marginBottom: theme.spacing.sm
  },
  limitBannerText: {
    flex: 1,
    color: theme.colors.warning,
    fontSize: theme.typography.caption,
    fontWeight: '700'
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm
  },
  input: {
    flex: 1,
    backgroundColor: theme.colors.navyCard,
    borderColor: theme.colors.navyBorder,
    borderWidth: 1,
    borderRadius: 24,
    minHeight: 48,
    paddingHorizontal: theme.spacing.md,
    color: theme.colors.surface,
    fontSize: theme.typography.body
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.warning,
    alignItems: 'center',
    justifyContent: 'center'
  },
  sendDisabled: {
    opacity: 0.4
  },
  sendPressed: {
    opacity: 0.85
  },
  footerMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: theme.spacing.xs + 2
  },
  privacyHint: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption - 1
  },
  charCount: {
    color: theme.colors.lavenderStrong,
    fontSize: theme.typography.caption - 1,
    fontWeight: '600'
  }
});
