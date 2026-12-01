import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BrandLogo } from '../../components/BrandLogo';
import {
  dashboardStatusMap,
  type HomeStatusMode
} from '../../mocks/dashboard';
import { getMissingProfileFields, type UserProfile } from '../../mocks/userProfile';
import { theme } from '../../theme';
import type { ModuleId } from '../../types/module';
import {
  ModuleRingsSection,
  type TrackedModuleId
} from './components/ModuleRingsSection';
import { StatusHeader } from './components/StatusHeader';

type Props = {
  onNavigate: (id: ModuleId) => void;
  mode: HomeStatusMode;
  outageStartedAt: Date | null;
  elapsedSeconds: number;
  reviewedModules: Record<TrackedModuleId, boolean>;
  onToggleReviewed: (id: TrackedModuleId) => void;
  onToggleMode: () => void;
  userProfile?: UserProfile;
};

export function DashboardScreen({
  onNavigate,
  mode,
  outageStartedAt,
  elapsedSeconds,
  reviewedModules,
  onToggleReviewed,
  onToggleMode,
  userProfile
}: Props) {
  const statusConfig = dashboardStatusMap[mode];
  const missingProfileFields = userProfile ? getMissingProfileFields(userProfile) : [];

  return (
    <View>
      <View style={styles.intro}>
        <View style={styles.introHeader}>
          <BrandLogo size={64} />
          <View style={styles.introTitle}>
            <Text style={styles.eyebrow}>{statusConfig.eyebrow}</Text>
            <Text style={styles.title}>{statusConfig.title}</Text>
          </View>
        </View>
        <Text style={styles.description}>{statusConfig.description}</Text>
      </View>

      {missingProfileFields.length > 0 && (
        <Pressable
          accessibilityRole="button"
          onPress={() => onNavigate('cuenta')}
          style={({ pressed }) => [styles.profileNotice, pressed && styles.noticePressed]}
        >
          <View style={styles.noticeHeader}>
            <Ionicons name="alert-circle-outline" size={18} color={theme.colors.priorityMedium} />
            <Text style={styles.noticeTitle}>Perfil del hogar incompleto (recomendado)</Text>
          </View>
          <Text style={styles.noticeBody}>
            Falta configurar: {missingProfileFields.join(', ')}. No es obligatorio, pero agilizará tus reportes a CFE si ocurre un apagón.
          </Text>
          <Text style={styles.noticeLink}>Completar en Mi cuenta →</Text>
        </Pressable>
      )}

      <StatusHeader
        config={statusConfig}
        onToggleMode={onToggleMode}
        outageStartedAt={outageStartedAt}
        elapsedSeconds={elapsedSeconds}
        userProfile={userProfile}
        onOpenAccount={() => onNavigate('cuenta')}
      />

      <ModuleRingsSection
        mode={mode}
        reviewedModules={reviewedModules}
        onToggleReviewed={onToggleReviewed}
        onNavigate={onNavigate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  intro: {
    marginBottom: theme.spacing.md
  },
  introHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  introTitle: { flex: 1 },
  eyebrow: {
    color: theme.colors.navySelected,
    fontSize: theme.typography.caption,
    fontWeight: '700',
    letterSpacing: 1
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.title,
    fontWeight: '700',
    marginTop: theme.spacing.xs
  },
  description: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    lineHeight: 21,
    marginTop: theme.spacing.xs
  },
  profileNotice: {
    backgroundColor: theme.colors.food,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.warning,
    marginBottom: theme.spacing.md
  },
  noticePressed: {
    opacity: 0.88
  },
  noticeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs + 2,
    marginBottom: theme.spacing.xs
  },
  noticeTitle: {
    color: theme.colors.navy,
    fontSize: theme.typography.caption + 2,
    fontWeight: '700',
    flex: 1
  },
  noticeBody: {
    color: theme.colors.text,
    fontSize: theme.typography.caption + 1,
    lineHeight: 18
  },
  noticeLink: {
    color: theme.colors.priorityMedium,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700',
    marginTop: theme.spacing.sm
  }
});
