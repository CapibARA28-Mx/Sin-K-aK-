import { useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View
} from 'react-native';
import {
  LumiChatView,
  type Exchange
} from '../features/asistente/LumiChatView';
import { theme } from '../theme';
import type { ModuleId } from '../types/module';

type Props = {
  onNavigate: (id: ModuleId) => void;
  outageActive?: boolean;
  exchanges: Exchange[];
  setExchanges: Dispatch<SetStateAction<Exchange[]>>;
};

export function LumiFloatingBubble({
  onNavigate,
  outageActive = false,
  exchanges,
  setExchanges
}: Props) {
  const [open, setOpen] = useState(false);
  const [showLabel, setShowLabel] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowLabel(false), 5000);
    return () => clearTimeout(timer);
  }, []);

  const handleGoToModule = (target: ModuleId) => {
    setOpen(false);
    onNavigate(target);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Abrir chat con Lumi"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.fab,
          !showLabel && styles.fabCompact,
          pressed && styles.fabPressed
        ]}
      >
        <View style={[styles.fabIcon, !showLabel && styles.fabIconCompact]}>
          <Text style={[styles.fabIconText, !showLabel && styles.fabIconTextCompact]}>✦</Text>
        </View>
        {showLabel && <Text style={styles.fabLabel}>Pregúntale a Lumi</Text>}
        {outageActive && (
          <View style={[styles.activeDot, !showLabel && styles.activeDotCompact]} />
        )}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable
            style={styles.backdrop}
            accessibilityRole="button"
            accessibilityLabel="Cerrar chat de Lumi"
            onPress={() => setOpen(false)}
          />
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleRow}>
                <View style={styles.modalIcon}>
                  <Text style={styles.modalIconText}>✦</Text>
                </View>
                <View>
                  <Text style={styles.sheetTitle}>Lumi · Asistente IA</Text>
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

            <LumiChatView
              exchanges={exchanges}
              setExchanges={setExchanges}
              onNavigate={handleGoToModule}
              inModal
            />
          </View>
        </KeyboardAvoidingView>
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
    backgroundColor: 'rgba(5, 13, 27, 0.65)'
  },
  sheet: {
    backgroundColor: theme.colors.navyMuted,
    borderTopLeftRadius: theme.radius.lg,
    borderTopRightRadius: theme.radius.lg,
    maxHeight: '86%',
    borderTopWidth: 1,
    borderColor: theme.colors.navyBorder,
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.lg
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm + 2
  },
  sheetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  modalIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.navySelected,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm
  },
  modalIconText: {
    color: theme.colors.warning,
    fontSize: 18
  },
  sheetTitle: {
    color: theme.colors.surface,
    fontSize: theme.typography.section,
    fontWeight: '700'
  },
  sheetSubtitle: {
    color: theme.colors.lavenderStrong,
    fontSize: theme.typography.caption
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center'
  },
  closeText: {
    color: theme.colors.lavenderStrong,
    fontSize: 28,
    lineHeight: 30
  }
});
