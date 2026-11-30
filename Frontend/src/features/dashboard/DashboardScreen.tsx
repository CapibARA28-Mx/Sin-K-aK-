import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ModuleCard } from '../../components/ModuleCard';
import { ModuleHero } from '../../components/ModuleHero';
import { StatusBadge } from '../../components/StatusBadge';
import {
  dashboardQuickActions,
  dashboardStatusMap,
  type HomeStatusMode
} from '../../mocks/dashboard';
import { modules } from '../../mocks/modules';
import { theme } from '../../theme';
import type { ModuleId } from '../../types/module';
import { AssistantCard } from './components/AssistantCard';
import { StatusHeader } from './components/StatusHeader';

export function DashboardScreen({ onNavigate }: { onNavigate: (id: ModuleId) => void }) {
  const [mode, setMode] = useState<HomeStatusMode>('preparacion');
  const statusConfig = dashboardStatusMap[mode];

  const handleToggleMode = () => {
    setMode(prev => (prev === 'preparacion' ? 'apagon' : 'preparacion'));
  };

  return (
    <View>
      <StatusHeader config={statusConfig} onToggleMode={handleToggleMode} />

      <ModuleHero
        eyebrow={statusConfig.eyebrow}
        title={statusConfig.title}
        description={statusConfig.description}
        actionLabel={statusConfig.actionLabel}
        onActionPress={() => onNavigate(statusConfig.actionTarget)}
        highlightsTitle={statusConfig.highlightsTitle}
        highlights={statusConfig.highlights}
      />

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

      <Text style={styles.section}>¿Qué necesitas hoy?</Text>
      {modules.map(module => (
        <ModuleCard key={module.id} module={module} onPress={() => onNavigate(module.id)} />
      ))}

      <AssistantCard onNavigate={onNavigate} />
    </View>
  );
}

const styles = StyleSheet.create({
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
