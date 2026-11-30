import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';
import { ActionButton } from './ActionButton';

type Props = {
  eyebrow: string;
  title: string;
  description: string;
  actionLabel?: string;
  onActionPress?: () => void;
  highlightsTitle?: string;
  highlights?: string[];
};

export function ModuleHero({
  eyebrow,
  title,
  description,
  actionLabel,
  onActionPress,
  highlightsTitle = 'En este módulo',
  highlights
}: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>{eyebrow.toUpperCase()}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>

      {actionLabel && onActionPress && (
        <ActionButton label={actionLabel} onPress={onActionPress} style={styles.actionButton} />
      )}

      {highlights && highlights.length > 0 && (
        <View style={styles.highlightsBox}>
          <Text style={styles.highlightsTitle}>{highlightsTitle}</Text>
          {highlights.map((item, index) => (
            <View key={item} style={styles.highlightRow}>
              <View style={styles.stepBadge}>
                <Text style={styles.stepNumber}>{index + 1}</Text>
              </View>
              <Text style={styles.highlightText}>{item}</Text>
            </View>
          ))}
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
    fontSize: theme.typography.title,
    fontWeight: '700',
    marginTop: theme.spacing.sm
  },
  description: {
    color: theme.colors.lavenderStrong,
    fontSize: theme.typography.body,
    lineHeight: 22,
    marginTop: theme.spacing.sm
  },
  actionButton: {
    marginTop: theme.spacing.lg
  },
  highlightsBox: {
    marginTop: theme.spacing.lg,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.navyMuted,
    borderWidth: 1,
    borderColor: theme.colors.navyBorder
  },
  highlightsTitle: {
    color: theme.colors.lavenderStrong,
    fontSize: theme.typography.caption,
    fontWeight: '700',
    marginBottom: theme.spacing.sm
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.navyCard,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 2,
    marginTop: theme.spacing.sm
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.navySelected,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm + 4
  },
  stepNumber: {
    color: theme.colors.lavender,
    fontSize: theme.typography.caption,
    fontWeight: '700'
  },
  highlightText: {
    flex: 1,
    color: theme.colors.surface,
    fontSize: theme.typography.body,
    fontWeight: '500'
  }
});
