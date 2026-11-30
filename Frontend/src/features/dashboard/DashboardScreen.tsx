import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '../../components/StatusBadge';
import {
  dashboardQuickActions,
  dashboardStatusMap,
  type HomeStatusMode
} from '../../mocks/dashboard';
import { theme } from '../../theme';
import type { ModuleId } from '../../types/module';
import { AssistantCard } from './components/AssistantCard';
import { ModuleRingsSection } from './components/ModuleRingsSection';
import { StatusHeader } from './components/StatusHeader';

type Props = {
  onNavigate: (id: ModuleId) => void;
  mode: HomeStatusMode;
  outageStartedAt: Date | null;
  elapsedSeconds: number;
  onToggleMode: () => void;
};

export function DashboardScreen({
  onNavigate,
  mode,
  outageStartedAt,
  elapsedSeconds,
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

      <ModuleRingsSection mode={mode} onNavigate={onNavigate} />

      <Text style={styles.section}>Accesos rápidos</Text>
      <View style={styles.quickList}>
        {dashboardQuickActions.map(item => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            onPress={() => onNavigate(item.target)}
            style={({ pressed }) => [styles.quickCard, pressed && styles.pressed]}
          >
            <StatusBadge label={item.badge} tone={item.tone} />
            <Text style={styles.quickTitle}>{item.title}</Text>
            <Text style={styles.quickSubtitle}>{item.subtitle}</Text>
            <Text style={styles.quickLink}>Abrir →</Text>
          </Pressable>
        ))}
      </View>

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
  },
  section: {
    color: theme.colors.text,
    fontSize: theme.typography.section,
    fontWeight: '700',
    marginBottom: theme.spacing.md
  },
  quickList: {
    marginBottom: theme.spacing.lg,
    gap: theme.spacing.sm
  },
  quickCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  pressed: {
    opacity: 0.85
  },
  quickTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.body + 1,
    fontWeight: '700',
    marginTop: theme.spacing.sm
  },
  quickSubtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    lineHeight: 20,
    marginTop: theme.spacing.xs
  },
  quickLink: {
    color: theme.colors.accentGreen,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700',
    marginTop: theme.spacing.sm
  }
});
