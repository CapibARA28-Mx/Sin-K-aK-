import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';
import type { ModuleId } from '../types/module';
import { ActionButton } from './ActionButton';

type Props = {
  onNavigate: (id: ModuleId) => void;
  outageActive?: boolean;
};

type QuickPrompt = {
  id: string;
  question: string;
  answer: string;
  target: ModuleId;
  targetLabel: string;
};

const quickPrompts: QuickPrompt[] = [
  {
    id: 'prompt-refri',
    question: '¿Cuánto aguanta mi refrigerador sin luz?',
    answer:
      'Si permanece cerrado, un refrigerador conserva el frío cerca de 4 horas y un congelador lleno hasta 48 horas. Revisa tus perecederos con prioridad alta.',
    target: 'alimentos',
    targetLabel: 'Ir a Alimentos →'
  },
  {
    id: 'prompt-cfe',
    question: '¿Cómo preparo mi reporte para CFE?',
    answer:
      'Reúne tu ubicación, fecha, hora de inicio y descripción de la falla. Si activaste el modo apagón, puedes importar el tiempo sin luz directo al reporte.',
    target: 'reportes',
    targetLabel: 'Ir a Reportes CFE →'
  }
];

export function LumiFloatingBubble({ onNavigate, outageActive = false }: Props) {
  const [open, setOpen] = useState(false);
  const [showLabel, setShowLabel] = useState(true);
  const [selectedPromptId, setSelectedPromptId] = useState<string>(quickPrompts[0].id);

  useEffect(() => {
    const timer = setTimeout(() => setShowLabel(false), 5000);
    return () => clearTimeout(timer);
  }, []);

  const selectedPrompt =
    quickPrompts.find(prompt => prompt.id === selectedPromptId) ?? quickPrompts[0];

  const handleGoToModule = (target: ModuleId) => {
    setOpen(false);
    onNavigate(target);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Abrir asistente Lumi"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.fab, !showLabel && styles.fabCompact, pressed && styles.fabPressed]}
      >
        <View style={[styles.fabIcon, !showLabel && styles.fabIconCompact]}>
          <Text style={[styles.fabIconText, !showLabel && styles.fabIconTextCompact]}>✦</Text>
        </View>
        {showLabel && <Text style={styles.fabLabel}>Pregúntale a Lumi</Text>}
        {outageActive && <View style={[styles.activeDot, !showLabel && styles.activeDotCompact]} />}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.backdrop}
            accessibilityRole="button"
            accessibilityLabel="Cerrar asistente Lumi"
            onPress={() => setOpen(false)}
          />
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleRow}>
                <View style={styles.fabIcon}>
                  <Text style={styles.fabIconText}>✦</Text>
                </View>
                <View>
                  <Text style={styles.sheetTitle}>Lumi · Asistente</Text>
                  <Text style={styles.sheetSubtitle}>
                    Orientación rápida durante apagones
                  </Text>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar"
                onPress={() => setOpen(false)}
                style={styles.closeButton}
              >
                <Text style={styles.closeText}>×</Text>
              </Pressable>
            </View>

            <Text style={styles.sectionLabel}>PREGUNTAS RÁPIDAS</Text>
            <View style={styles.promptList}>
              {quickPrompts.map(prompt => {
                const isSelected = prompt.id === selectedPrompt.id;
                return (
                  <Pressable
                    key={prompt.id}
                    accessibilityRole="button"
                    onPress={() => setSelectedPromptId(prompt.id)}
                    style={[styles.promptChip, isSelected && styles.promptChipSelected]}
                  >
                    <Text
                      style={[
                        styles.promptChipText,
                        isSelected && styles.promptChipTextSelected
                      ]}
                    >
                      {prompt.question}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.answerBox}>
              <Text style={styles.answerText}>{selectedPrompt.answer}</Text>
            </View>

            <View style={styles.sheetActions}>
              <ActionButton
                label={selectedPrompt.targetLabel}
                onPress={() => handleGoToModule(selectedPrompt.target)}
                fullWidth
              />
              <ActionButton
                label="Abrir asistente →"
                onPress={() => handleGoToModule('asistente')}
                variant="secondary"
                fullWidth
              />
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: theme.spacing.md,
    bottom: theme.spacing.lg,
    zIndex: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.navy,
    paddingVertical: theme.spacing.sm + 2,
    paddingLeft: theme.spacing.sm + 2,
    paddingRight: theme.spacing.md,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.navyBorder,
    elevation: 6,
    shadowColor: '#050D1B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8
  },
  fabPressed: {
    opacity: 0.88
  },
  fabCompact: {
    width: 56,
    height: 56,
    padding: 0,
    justifyContent: 'center',
    backgroundColor: theme.colors.navySelected
  },
  fabIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.navySelected,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm
  },
  fabIconText: {
    color: theme.colors.lavender,
    fontSize: 16
  },
  fabIconTextCompact: { fontSize: 22, transform: [{ translateX: 2 }] },
  fabIconCompact: {
    marginRight: 0,
    backgroundColor: 'transparent'
  },
  fabLabel: {
    color: theme.colors.surface,
    fontSize: theme.typography.caption + 2,
    fontWeight: '700'
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.warning,
    marginLeft: theme.spacing.sm
  },
  activeDotCompact: {
    position: 'absolute',
    top: 8,
    right: 8,
    marginLeft: 0
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end'
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(5, 13, 27, 0.55)'
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.lg,
    borderTopRightRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xl
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md
  },
  sheetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  sheetTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.section,
    fontWeight: '700'
  },
  sheetSubtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center'
  },
  closeText: {
    color: theme.colors.textMuted,
    fontSize: 28,
    lineHeight: 30
  },
  sectionLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: theme.spacing.sm
  },
  promptList: {
    gap: theme.spacing.xs + 2,
    marginBottom: theme.spacing.md
  },
  promptChip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background
  },
  promptChipSelected: {
    backgroundColor: theme.colors.lavender,
    borderColor: theme.colors.navySelected
  },
  promptChipText: {
    color: theme.colors.text,
    fontSize: theme.typography.caption + 1,
    fontWeight: '600'
  },
  promptChipTextSelected: {
    color: theme.colors.navy,
    fontWeight: '700'
  },
  answerBox: {
    backgroundColor: theme.colors.infoBg,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md
  },
  answerText: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    lineHeight: 21
  },
  sheetActions: { gap: theme.spacing.md }
});
