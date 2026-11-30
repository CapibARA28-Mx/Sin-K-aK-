import { StyleSheet, Text, View } from 'react-native';
import {
  dashboardStatusMap,
  type HomeStatusMode
} from '../../mocks/dashboard';
import { theme } from '../../theme';
import type { ModuleId } from '../../types/module';
import { AssistantCard } from './components/AssistantCard';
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
};

export function DashboardScreen({
  onNavigate,
  mode,
  outageStartedAt,
  elapsedSeconds,
  reviewedModules,
  onToggleReviewed,
  onToggleMode
}: Props) {
  const statusConfig = dashboardStatusMap[mode];

  return (
    <View>
      <View style={styles.intro}>
        <Text style={styles.eyebrow}>{statusConfig.eyebrow}</Text>
        <Text style={styles.title}>{statusConfig.title}</Text>
        <Text style={styles.description}>{statusConfig.description}</Text>
      </View>

      <StatusHeader
        config={statusConfig}
        onToggleMode={onToggleMode}
        outageStartedAt={outageStartedAt}
        elapsedSeconds={elapsedSeconds}
      />

      <ModuleRingsSection
        mode={mode}
        reviewedModules={reviewedModules}
        onToggleReviewed={onToggleReviewed}
        onNavigate={onNavigate}
      />

      <AssistantCard onNavigate={onNavigate} />
    </View>
  );
}

const styles = StyleSheet.create({
  intro: {
    marginBottom: theme.spacing.md
  },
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
