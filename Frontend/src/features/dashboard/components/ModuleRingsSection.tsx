import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ModuleIcon } from '../../../components/ModuleIcon';
import { type HomeStatusMode } from '../../../mocks/dashboard';
import { modules } from '../../../mocks/modules';
import { getMissingProfileFields, type UserProfile } from '../../../mocks/userProfile';
import { theme } from '../../../theme';
import type { ModuleId } from '../../../types/module';

export type TrackedModuleId = Exclude<ModuleId, 'dashboard' | 'asistente' | 'cuenta'>;

type Props = {
  mode: HomeStatusMode;
  reviewedModules: Record<TrackedModuleId, boolean>;
  onToggleReviewed: (id: TrackedModuleId) => void;
  onNavigate: (id: ModuleId) => void;
  userProfile?: UserProfile;
};

const RING_SIZE = 74;
const RING_STROKE = 5;
const INNER_SIZE = RING_SIZE - RING_STROKE * 2 - 4;

const outageRecommendedOrder: TrackedModuleId[] = [
  'salud',
  'reportes',
  'alimentos',
  'comunicacion',
  'seguridad'
];

const outageStepGuidance: Record<TrackedModuleId, string> = {
  salud: 'Verifica equipos médicos eléctricos y medicamentos refrigerados.',
  reportes: 'Levanta tu reporte a CFE usando la hora de inicio del timer.',
  alimentos: 'Mantén el refrigerador cerrado y clasifica tus perecederos.',
  comunicacion: 'Avisa tu estado a tus contactos prioritarios.',
  seguridad: 'Desconecta aparatos sensibles y usa iluminación segura.'
};

type RingProps = {
  progress: number;
  ringColor: string;
  fillColor: string;
  moduleId: ModuleId;
  avatarUrl?: string;
  badgeText?: string;
  badgeColor?: string;
};

function CircularProgressIcon({
  progress,
  ringColor,
  fillColor,
  moduleId,
  avatarUrl,
  badgeText,
  badgeColor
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
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.avatarInsideCircle} />
        ) : (
          <ModuleIcon moduleId={moduleId} size={26} color={theme.colors.navy} />
        )}
      </View>

      {badgeText && (
        <View
          style={[
            styles.cornerBadge,
            { backgroundColor: badgeColor ?? theme.colors.priorityHigh }
          ]}
        >
          <Text style={styles.cornerBadgeText}>{badgeText}</Text>
        </View>
      )}
    </View>
  );
}

export function ModuleRingsSection({
  mode,
  reviewedModules,
  onToggleReviewed,
  onNavigate,
  userProfile
}: Props) {
  const isOutage = mode === 'apagon';
  const missingProfileFields = userProfile ? getMissingProfileFields(userProfile) : [];
  const profileCompletedFields = 3 - missingProfileFields.length;
  const profileProgress = Math.round((profileCompletedFields / 3) * 100);
  const profileComplete = missingProfileFields.length === 0;

  const orderedModules = isOutage
    ? outageRecommendedOrder
        .map(id => modules.find(m => m.id === id))
        .filter((m): m is (typeof modules)[number] => Boolean(m))
    : modules;

  const totalCount = outageRecommendedOrder.length;
  const completedCount = outageRecommendedOrder.filter(id => reviewedModules[id]).length;
  const overallPercent = Math.round((completedCount / totalCount) * 100);
  const nextPendingId = outageRecommendedOrder.find(id => !reviewedModules[id]);
  const nextPendingModule = nextPendingId
    ? modules.find(m => m.id === nextPendingId)
    : undefined;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>
          {isOutage ? 'GUÍA DE ACCIÓN EN APAGÓN' : 'MÓDULOS DEL HOGAR'}
        </Text>
        <Text style={styles.title}>
          {isOutage ? 'Orden recomendado de revisión' : '¿Qué necesitas hoy?'}
        </Text>
        <Text style={styles.subtitle}>
          {isOutage
            ? `Has revisado ${completedCount} de ${totalCount} módulos (${overallPercent}%). Sigue el orden numerado.`
            : `Avance de preparación: ${completedCount} de ${totalCount} módulos listos.`}
        </Text>

        <View style={styles.progressBarTrack}>
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${overallPercent}%`,
                backgroundColor:
                  overallPercent === 100
                    ? theme.colors.priorityLow
                    : isOutage
                      ? theme.colors.warning
                      : theme.colors.lavenderStrong
              }
            ]}
          />
        </View>
      </View>

      <View style={styles.grid}>
        {orderedModules.map((module, index) => {
          if (module.id === 'dashboard') return null;
          const trackedId = module.id as TrackedModuleId;
          const isDone = reviewedModules[trackedId];
          const isNext = isOutage && trackedId === nextPendingId;
          const progress = isDone ? 100 : isNext ? 35 : isOutage ? 15 : 50;

          const ringColor = isDone
            ? theme.colors.priorityLow
            : isNext
              ? theme.colors.priorityHigh
              : theme.colors.warning;

          const badgeText = isOutage
            ? isDone
              ? '✓'
              : `${index + 1}`
            : isDone
              ? '✓'
              : '!';

          const badgeColor = isDone
            ? theme.colors.priorityLow
            : isNext
              ? theme.colors.priorityHigh
              : theme.colors.navySelected;

          return (
            <Pressable
              key={module.id}
              accessibilityRole="button"
              accessibilityLabel={`${module.title}, ${isDone ? 'revisado' : 'pendiente'}`}
              onPress={() => onNavigate(module.id)}
              style={({ pressed }) => [styles.moduleTile, pressed && styles.tilePressed]}
            >
              <CircularProgressIcon
                progress={progress}
                ringColor={ringColor}
                fillColor={module.tint}
                moduleId={trackedId}
                badgeText={badgeText}
                badgeColor={badgeColor}
              />
              <Text style={styles.moduleTitle}>{module.title}</Text>
              <Text
                style={[
                  styles.moduleStatus,
                  isDone
                    ? styles.statusComplete
                    : isNext
                      ? styles.statusUrgent
                      : styles.statusPending
                ]}
              >
                {isDone ? 'Revisado ✓' : isNext ? 'Siguiente paso' : 'Por revisar'}
              </Text>
            </Pressable>
          );
        })}

        {userProfile && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Mi cuenta, ${profileProgress}% completado`}
            onPress={() => onNavigate('cuenta')}
            style={({ pressed }) => [styles.moduleTile, pressed && styles.tilePressed]}
          >
            <CircularProgressIcon
              progress={profileComplete ? 100 : Math.max(15, profileProgress)}
              ringColor={profileComplete ? theme.colors.priorityLow : theme.colors.warning}
              fillColor={theme.colors.lavender}
              moduleId="cuenta"
              avatarUrl={userProfile.avatarUrl}
              badgeText={profileComplete ? '✓' : '!'}
              badgeColor={profileComplete ? theme.colors.priorityLow : theme.colors.navySelected}
            />
            <Text style={styles.moduleTitle}>Mi cuenta</Text>
            <Text
              style={[
                styles.moduleStatus,
                profileComplete ? styles.statusComplete : styles.statusPending
              ]}
            >
              {profileComplete ? 'Listo ✓' : 'Incompleto'}
            </Text>
          </Pressable>
        )}
      </View>

      {isOutage && nextPendingModule && nextPendingId && (
        <View style={styles.guideBox}>
          <Text style={styles.guideEyebrow}>
            SIGUIENTE PASO RECOMENDADO (#
            {outageRecommendedOrder.indexOf(nextPendingId) + 1})
          </Text>
          <Text style={styles.guideTitle}>{nextPendingModule.title}</Text>
          <Text style={styles.guideText}>{outageStepGuidance[nextPendingId]}</Text>
          <View style={styles.guideActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => onNavigate(nextPendingId)}
              style={styles.guidePrimaryBtn}
            >
              <Text style={styles.guidePrimaryText}>Abrir {nextPendingModule.title} →</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => onToggleReviewed(nextPendingId)}
              style={styles.guideSecondaryBtn}
            >
              <Text style={styles.guideSecondaryText}>Marcar revisado</Text>
            </Pressable>
          </View>
        </View>
      )}

      {isOutage && !nextPendingModule && (
        <View style={styles.doneBox}>
          <Text style={styles.doneText}>
            ✓ Ya revisaste los 5 módulos clave durante este apagón.
          </Text>
        </View>
      )}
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
  progressBarTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: theme.colors.navyBorder,
    marginTop: theme.spacing.md,
    overflow: 'hidden'
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 999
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
    justifyContent: 'center',
    overflow: 'hidden'
  },
  avatarInsideCircle: {
    width: INNER_SIZE,
    height: INNER_SIZE,
    borderRadius: INNER_SIZE / 2
  },
  cornerBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 5,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: theme.colors.navy,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cornerBadgeText: {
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
  },
  guideBox: {
    marginTop: theme.spacing.lg,
    backgroundColor: theme.colors.navyCard,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.navyBorder
  },
  guideEyebrow: {
    color: theme.colors.warning,
    fontSize: theme.typography.caption - 1,
    fontWeight: '700',
    letterSpacing: 0.8
  },
  guideTitle: {
    color: theme.colors.surface,
    fontSize: theme.typography.body + 1,
    fontWeight: '700',
    marginTop: theme.spacing.xs
  },
  guideText: {
    color: theme.colors.lavender,
    fontSize: theme.typography.caption + 1,
    lineHeight: 19,
    marginTop: theme.spacing.xs
  },
  guideActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md
  },
  guidePrimaryBtn: {
    backgroundColor: theme.colors.warning,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.sm
  },
  guidePrimaryText: {
    color: theme.colors.navy,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  guideSecondaryBtn: {
    backgroundColor: theme.colors.navyMuted,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.navyBorder
  },
  guideSecondaryText: {
    color: theme.colors.lavenderStrong,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  doneBox: {
    marginTop: theme.spacing.lg,
    backgroundColor: theme.colors.navyCard,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.priorityLow
  },
  doneText: {
    color: '#6EE7B7',
    fontSize: theme.typography.body - 1,
    fontWeight: '700',
    textAlign: 'center'
  }
});
