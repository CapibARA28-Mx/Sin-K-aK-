import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '../../../components/StatusBadge';
import type { DashboardStatusConfig } from '../../../mocks/dashboard';
import { theme } from '../../../theme';

type Props = {
  config: DashboardStatusConfig;
  onToggleMode: () => void;
};

export function StatusHeader({ config, onToggleMode }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.statusBlock}>
          <Text style={styles.caption}>ESTADO ACTUAL</Text>
          <StatusBadge label={config.badgeLabel} tone={config.badgeTone} showDot />
        </View>
        <View style={styles.profileBlock}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>⌂</Text>
          </View>
          <View>
            <Text style={styles.profileTitle}>Mi hogar</Text>
            <Text style={styles.profileSubtitle}>Perfil familiar</Text>
          </View>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={onToggleMode}
        style={({ pressed }) => [styles.toggleButton, pressed && styles.pressed]}
      >
        <Text style={styles.toggleText}>{config.toggleLabel}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.sm
  },
  statusBlock: {
    gap: theme.spacing.xs
  },
  caption: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '700',
    letterSpacing: 0.8
  },
  profileBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.lavender,
    alignItems: 'center',
    justifyContent: 'center'
  },
  avatarText: {
    color: theme.colors.navySelected,
    fontSize: 18,
    fontWeight: '700'
  },
  profileTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '700'
  },
  profileSubtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption
  },
  toggleButton: {
    marginTop: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center'
  },
  pressed: {
    opacity: 0.75
  },
  toggleText: {
    color: theme.colors.navySelected,
    fontSize: theme.typography.caption,
    fontWeight: '700'
  }
});
