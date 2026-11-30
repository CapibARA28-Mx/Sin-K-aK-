import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  moduleProgressByMode,
  type HomeStatusMode
} from '../../../mocks/dashboard';
import { modules } from '../../../mocks/modules';
import { theme } from '../../../theme';
import type { ModuleId } from '../../../types/module';

type Props = {
  mode: HomeStatusMode;
  onNavigate: (id: ModuleId) => void;
};

const RING_SIZE = 74;
const RING_STROKE = 5;
const INNER_SIZE = RING_SIZE - RING_STROKE * 2 - 4;

type RingProps = {
  progress: number;
  ringColor: string;
  fillColor: string;
  icon: string;
  showAlert: boolean;
};

function CircularProgressIcon({
  progress,
  ringColor,
  fillColor,
  icon,
  showAlert
}: RingProps) {
  const clamped = Math.max(0, Math.min(100, progress));
  const rightDeg = clamped <= 50 ? (clamped / 50) * 180 : 180;
  const leftDeg = clamped <= 50 ? 0 : ((clamped - 50) / 50) * 180;

  return (
    <View style={styles.ringWrapper}>
      <View style={styles.ringTrack} />

      <View style={styles.halfRightContainer}>
        <View
          style={[
            styles.halfCircleRight,
            {
              borderColor: ringColor,
              transform: [{ rotate: `${rightDeg - 180}deg` }]
            }
          ]}
        />
      </View>

      {clamped > 50 && (
        <View style={styles.halfLeftContainer}>
          <View
            style={[
              styles.halfCircleLeft,
              {
                borderColor: ringColor,
                transform: [{ rotate: `${leftDeg - 180}deg` }]
              }
            ]}
          />
        </View>
      )}

      <View style={[styles.innerCircle, { backgroundColor: fillColor }]}>
        <Text style={styles.circleIcon}>{icon}</Text>
      </View>

      {showAlert && (
        <View style={styles.alertBadge}>
          <Text style={styles.alertBadgeText}>!</Text>
        </View>
      )}
    </View>
  );
}

export function ModuleRingsSection({ mode, onNavigate }: Props) {
  const progressMap = moduleProgressByMode[mode];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>
          {mode === 'apagon' ? 'PRIORIDADES EN APAGÓN' : 'MÓDULOS DEL HOGAR'}
        </Text>
        <Text style={styles.title}>¿Qué necesitas hoy?</Text>
        <Text style={styles.subtitle}>
          {mode === 'apagon'
            ? 'Los anillos amarillos o rojos indican módulos con acciones pendientes.'
            : 'El anillo alrededor de cada módulo muestra qué tan configurado está.'}
        </Text>
      </View>

      <View style={styles.grid}>
        {modules.map(module => {
          if (module.id === 'dashboard') return null;
          const info = progressMap[module.id];
          const isComplete = info.progress >= 100;
          const ringColor = isComplete
            ? theme.colors.priorityLow
            : info.urgent
              ? theme.colors.priorityHigh
              : theme.colors.warning;

          return (
            <Pressable
              key={module.id}
              accessibilityRole="button"
              accessibilityLabel={`${module.title}, ${info.progress}% completado, ${info.statusLabel}`}
              onPress={() => onNavigate(module.id)}
              style={({ pressed }) => [styles.moduleTile, pressed && styles.tilePressed]}
            >
              <CircularProgressIcon
                progress={info.progress}
                ringColor={ringColor}
                fillColor={module.tint}
                icon={module.icon}
                showAlert={!isComplete && info.urgent}
              />
              <Text style={styles.moduleTitle}>{module.title}</Text>
              <Text
                style={[
                  styles.moduleStatus,
                  isComplete
                    ? styles.statusComplete
                    : info.urgent
                      ? styles.statusUrgent
                      : styles.statusPending
                ]}
              >
                {info.statusLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.navy,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.navyBorder
  },
  header: {
    marginBottom: theme.spacing.lg
  },
  eyebrow: {
    color: theme.colors.warning,
    fontSize: theme.typography.caption,
    fontWeight: '700',
    letterSpacing: 1
  },
  title: {
    color: theme.colors.surface,
    fontSize: theme.typography.section + 2,
    fontWeight: '700',
    marginTop: theme.spacing.xs
  },
  subtitle: {
    color: theme.colors.lavenderStrong,
    fontSize: theme.typography.caption + 1,
    lineHeight: 18,
    marginTop: theme.spacing.xs
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    rowGap: theme.spacing.lg,
    columnGap: theme.spacing.sm
  },
  moduleTile: {
    width: '30%',
    minWidth: 92,
    alignItems: 'center'
  },
  tilePressed: {
    opacity: 0.8
  },
  ringWrapper: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm
  },
  ringTrack: {
    position: 'absolute',
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: RING_STROKE,
    borderColor: theme.colors.navyBorder
  },
  halfRightContainer: {
    position: 'absolute',
    right: 0,
    width: RING_SIZE / 2,
    height: RING_SIZE,
    overflow: 'hidden'
  },
  halfCircleRight: {
    position: 'absolute',
    right: 0,
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: RING_STROKE,
    borderLeftColor: 'transparent',
    borderBottomColor: 'transparent'
  },
  halfLeftContainer: {
    position: 'absolute',
    left: 0,
    width: RING_SIZE / 2,
    height: RING_SIZE,
    overflow: 'hidden'
  },
  halfCircleLeft: {
    position: 'absolute',
    left: 0,
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: RING_STROKE,
    borderRightColor: 'transparent',
    borderTopColor: 'transparent'
  },
  innerCircle: {
    width: INNER_SIZE,
    height: INNER_SIZE,
    borderRadius: INNER_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center'
  },
  circleIcon: {
    fontSize: 24,
    color: theme.colors.navy
  },
  alertBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: theme.colors.priorityHigh,
    borderWidth: 2,
    borderColor: theme.colors.navy,
    alignItems: 'center',
    justifyContent: 'center'
  },
  alertBadgeText: {
    color: theme.colors.surface,
    fontSize: 11,
    fontWeight: '700'
  },
  moduleTitle: {
    color: theme.colors.surface,
    fontSize: theme.typography.caption + 2,
    fontWeight: '700',
    textAlign: 'center'
  },
  moduleStatus: {
    fontSize: theme.typography.caption - 1,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 2
  },
  statusComplete: {
    color: '#6EE7B7'
  },
  statusPending: {
    color: theme.colors.warning
  },
  statusUrgent: {
    color: '#FCA5A5'
  }
});
