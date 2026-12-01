import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '../../../components/StatusBadge';
import type { DashboardStatusConfig } from '../../../mocks/dashboard';
import { getMissingProfileFields, type UserProfile } from '../../../mocks/userProfile';
import { theme } from '../../../theme';
import { formatOutageClock, formatTimeHHMM } from '../../../utils/outageTimer';

type Props = {
  config: DashboardStatusConfig;
  onToggleMode: () => void;
  outageStartedAt?: Date | null;
  elapsedSeconds?: number;
  userProfile?: UserProfile;
  onOpenAccount?: () => void;
};

export function StatusHeader({
  config,
  onToggleMode,
  outageStartedAt = null,
  elapsedSeconds = 0,
  userProfile,
  onOpenAccount
}: Props) {
  const isOutageActive = outageStartedAt !== null;
  const missingFields = userProfile ? getMissingProfileFields(userProfile) : [];
  const profileIncomplete = missingFields.length > 0;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.statusBlock}>
          <Text style={styles.caption}>ESTADO ACTUAL</Text>
          <StatusBadge label={config.badgeLabel} tone={config.badgeTone} showDot />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Abrir perfil del hogar"
          onPress={onOpenAccount}
          disabled={!onOpenAccount}
          style={styles.profileBlock}
        >
          {userProfile?.avatarUrl ? (
            <Image source={{ uri: userProfile.avatarUrl }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>⌂</Text>
            </View>
          )}
          <View>
            <Text style={styles.profileTitle} numberOfLines={1}>
              {userProfile?.titular.trim() || 'Mi hogar'}
            </Text>
            <Text
              style={[
                styles.profileSubtitle,
                profileIncomplete && styles.profileIncompleteText
              ]}
            >
              {profileIncomplete ? 'Perfil incompleto' : 'Perfil familiar'}
            </Text>
          </View>
        </Pressable>
      </View>

      {isOutageActive && (
        <View style={styles.timerBox}>
          <View>
            <Text style={styles.timerCaption}>TIEMPO SIN ENERGÍA</Text>
            <Text style={styles.timerClock}>{formatOutageClock(elapsedSeconds)}</Text>
          </View>
          <View style={styles.timerMeta}>
            <Text style={styles.timerMetaLabel}>Inicio registrado</Text>
            <Text style={styles.timerMetaValue}>{formatTimeHHMM(outageStartedAt)} h</Text>
          </View>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        onPress={onToggleMode}
        style={({ pressed }) => [
          styles.toggleButton,
          isOutageActive && styles.toggleButtonActive,
          pressed && styles.pressed
        ]}
      >
        <Text style={[styles.toggleText, isOutageActive && styles.toggleTextActive]}>
          {config.toggleLabel}
        </Text>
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
  avatarImage: {
    width: 36,
    height: 36,
    borderRadius: 18
  },
  avatarText: {
    color: theme.colors.navySelected,
    fontSize: 18,
    fontWeight: '700'
  },
  profileTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '700',
    maxWidth: 130
  },
  profileSubtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption
  },
  profileIncompleteText: {
    color: theme.colors.priorityMedium,
    fontWeight: '700'
  },
  timerBox: {
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.navy,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  timerCaption: {
    color: theme.colors.warning,
    fontSize: theme.typography.caption - 1,
    fontWeight: '700',
    letterSpacing: 0.8
  },
  timerClock: {
    color: theme.colors.surface,
    fontSize: 24,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    marginTop: 2
  },
  timerMeta: {
    alignItems: 'flex-end'
  },
  timerMetaLabel: {
    color: theme.colors.lavenderStrong,
    fontSize: theme.typography.caption
  },
  timerMetaValue: {
    color: theme.colors.surface,
    fontSize: theme.typography.body,
    fontWeight: '700',
    marginTop: 2
  },
  toggleButton: {
    marginTop: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 2,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center'
  },
  toggleButtonActive: {
    backgroundColor: theme.colors.priorityHighBg,
    borderColor: theme.colors.priorityHigh
  },
  pressed: {
    opacity: 0.75
  },
  toggleText: {
    color: theme.colors.navySelected,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  toggleTextActive: {
    color: theme.colors.priorityHigh
  }
});
