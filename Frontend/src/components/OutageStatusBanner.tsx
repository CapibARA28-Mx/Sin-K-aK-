import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { HomeStatusMode } from '../mocks/dashboard';
import { theme } from '../theme';
import type { ModuleId } from '../types/module';
import { formatOutageClock, formatTimeHHMM } from '../utils/outageTimer';

type Props = {
  mode: HomeStatusMode;
  currentScreen: ModuleId;
  outageStartedAt: Date | null;
  elapsedSeconds: number;
  onToggleMode: () => void;
  onNavigate: (id: ModuleId) => void;
};

export function OutageStatusBanner({
  mode,
  currentScreen,
  outageStartedAt,
  elapsedSeconds,
  onToggleMode,
  onNavigate
}: Props) {
  const isOutage = mode === 'apagon' && outageStartedAt !== null;

  if (!isOutage && currentScreen === 'dashboard') {
    return null;
  }

  return (
    <View style={[styles.bar, isOutage ? styles.barOutage : styles.barPrep]}>
      <View style={styles.left}>
        <View style={[styles.dot, isOutage ? styles.dotOutage : styles.dotPrep]} />
        <Ionicons
          name={isOutage ? 'flash' : 'shield-checkmark-outline'}
          size={16}
          color={isOutage ? theme.colors.warning : theme.colors.accentGreen}
          style={styles.icon}
        />
        <View style={styles.textBlock}>
          <Text style={[styles.title, isOutage ? styles.titleOutage : styles.titlePrep]}>
            {isOutage
              ? `Apagón iniciado · ${formatOutageClock(elapsedSeconds)}`
              : 'Modo preparación · Sin apagón'}
          </Text>
          {isOutage && outageStartedAt && (
            <Text style={styles.subtitle}>
              Inicio: {formatTimeHHMM(outageStartedAt)} h
            </Text>
          )}
        </View>
      </View>

      {isOutage ? (
        currentScreen !== 'reportes' ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => onNavigate('reportes')}
            style={styles.actionPill}
          >
            <Text style={styles.actionPillText}>CFE →</Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={onToggleMode}
            style={styles.stopPill}
          >
            <Text style={styles.stopPillText}>Finalizar</Text>
          </Pressable>
        )
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={onToggleMode}
          style={styles.startPill}
        >
          <Text style={styles.startPillText}>Iniciar apagón</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1
  },
  barOutage: {
    backgroundColor: '#2A1622',
    borderBottomColor: '#5B2333'
  },
  barPrep: {
    backgroundColor: theme.colors.surface,
    borderBottomColor: theme.colors.border
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: theme.spacing.sm
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: theme.spacing.xs + 2
  },
  dotOutage: {
    backgroundColor: theme.colors.priorityHigh
  },
  dotPrep: {
    backgroundColor: theme.colors.priorityLow
  },
  icon: {
    marginRight: theme.spacing.xs + 2
  },
  textBlock: {
    flex: 1
  },
  title: {
    fontSize: theme.typography.caption + 1,
    fontWeight: '700',
    fontVariant: ['tabular-nums']
  },
  titleOutage: {
    color: theme.colors.surface
  },
  titlePrep: {
    color: theme.colors.text
  },
  subtitle: {
    color: theme.colors.warning,
    fontSize: theme.typography.caption - 1,
    fontWeight: '600',
    marginTop: 1
  },
  actionPill: {
    backgroundColor: theme.colors.warning,
    paddingHorizontal: theme.spacing.sm + 4,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: 999
  },
  actionPillText: {
    color: theme.colors.navy,
    fontSize: theme.typography.caption,
    fontWeight: '700'
  },
  stopPill: {
    backgroundColor: theme.colors.priorityHighBg,
    paddingHorizontal: theme.spacing.sm + 4,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: 999
  },
  stopPillText: {
    color: theme.colors.priorityHigh,
    fontSize: theme.typography.caption,
    fontWeight: '700'
  },
  startPill: {
    backgroundColor: theme.colors.navy,
    paddingHorizontal: theme.spacing.sm + 4,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: 999
  },
  startPillText: {
    color: theme.colors.surface,
    fontSize: theme.typography.caption,
    fontWeight: '700'
  }
});
