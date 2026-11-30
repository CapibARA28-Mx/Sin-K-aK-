import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';

export type StatusBadgeTone = 'high' | 'medium' | 'low' | 'active' | 'info';

type Props = {
  label: string;
  tone?: StatusBadgeTone;
  showDot?: boolean;
};

const tonePalette: Record<StatusBadgeTone, { bg: string; text: string; dot: string }> = {
  high: {
    bg: theme.colors.priorityHighBg,
    text: theme.colors.priorityHigh,
    dot: theme.colors.priorityHigh
  },
  medium: {
    bg: theme.colors.priorityMediumBg,
    text: theme.colors.priorityMedium,
    dot: theme.colors.warning
  },
  low: {
    bg: theme.colors.priorityLowBg,
    text: theme.colors.priorityLow,
    dot: theme.colors.priorityLow
  },
  active: {
    bg: theme.colors.food,
    text: theme.colors.navy,
    dot: theme.colors.warning
  },
  info: {
    bg: theme.colors.infoBg,
    text: theme.colors.infoText,
    dot: theme.colors.infoText
  }
};

export function StatusBadge({ label, tone = 'info', showDot = false }: Props) {
  const palette = tonePalette[tone];

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      {showDot && <View style={[styles.dot, { backgroundColor: palette.dot }]} />}
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: theme.spacing.sm + 4,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: 999
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: theme.spacing.xs + 2
  },
  label: {
    fontSize: theme.typography.caption,
    fontWeight: '700'
  }
});
