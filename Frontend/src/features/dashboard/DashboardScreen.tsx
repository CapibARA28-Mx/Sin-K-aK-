import { StyleSheet, Text, View } from 'react-native';
import { BrandLogo } from '../../components/BrandLogo';
import {
  dashboardStatusMap,
  type HomeStatusMode
} from '../../mocks/dashboard';
import type { UserProfile } from '../../mocks/userProfile';
import { theme } from '../../theme';
import type { ModuleId } from '../../types/module';
import {
  ModuleRingsSection,
  type TrackedModuleId
} from './components/ModuleRingsSection';
import { StatusHeader } from './components/StatusHeader';
import { PredictiveDemoCard } from './components/PredictiveDemoCard';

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

      <StatusHeader
        config={statusConfig}
        onToggleMode={onToggleMode}
        outageStartedAt={outageStartedAt}
        elapsedSeconds={elapsedSeconds}
        userProfile={userProfile}
        onOpenAccount={() => onNavigate('cuenta')}
      />

      <PredictiveDemoCard />

      <ModuleRingsSection
        mode={mode}
        reviewedModules={reviewedModules}
        onToggleReviewed={onToggleReviewed}
        onNavigate={onNavigate}
        userProfile={userProfile}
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
  }
});
