import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '../../../components/StatusBadge';
import {
  foodPriorityMeta,
  type FoodPriority,
  type FoodStorage
} from '../../../mocks/alimentos';
import {
  calculateOutageShelfLifeStats,
  calculateShelfLifeStats
} from '../../../mocks/foodCatalog';
import { theme } from '../../../theme';

export type FoodCardItem = {
  id: string;
  name: string;
  storage: FoodStorage;
  priority: FoodPriority;
  note: string;
  reviewed: boolean;
  imageUrl?: string;
  shelfLifeDays: number;
  daysInStorage: number;
  purchaseDate?: string;
};

type Props = {
  item: FoodCardItem;
  outageActive?: boolean;
  outageElapsedSeconds?: number;
  onToggleReviewed: (id: string) => void;
  onRemove: (id: string) => void;
};

export function FoodItemCard({
  item,
  outageActive = false,
  outageElapsedSeconds = 0,
  onToggleReviewed,
  onRemove
}: Props) {
  const [imageFailed, setImageFailed] = useState(false);
  const meta = foodPriorityMeta[item.priority];
  const normalStats = calculateShelfLifeStats(item.shelfLifeDays, item.daysInStorage);
  const outageStats = outageActive
    ? calculateOutageShelfLifeStats(
        item.shelfLifeDays,
        item.daysInStorage,
        item.storage,
        item.priority,
        outageElapsedSeconds
      )
    : null;

  const activePercent = outageStats ? outageStats.percentRemaining : normalStats.percentRemaining;
  const activeTone = outageStats ? outageStats.tone : normalStats.tone;
  const activeLabel = outageStats ? outageStats.remainingLabel : normalStats.remainingLabel;

  const barColor =
    activeTone === 'high'
      ? theme.colors.priorityHigh
      : activeTone === 'medium'
        ? theme.colors.warning
        : theme.colors.priorityLow;

  return (
    <View style={[styles.card, item.reviewed && styles.cardReviewed]}>
      <View style={styles.topRow}>
        {item.imageUrl && !imageFailed ? (
          <Image
            source={{ uri: item.imageUrl }}
            onError={() => setImageFailed(true)}
            style={styles.thumbnail}
          />
        ) : (
          <View style={styles.placeholderThumb}>
            <Ionicons name="restaurant-outline" size={24} color={theme.colors.navy} />
          </View>
        )}

        <View style={styles.mainInfo}>
          <View style={styles.badgesRow}>
            <StatusBadge label={meta.badgeLabel} tone={meta.tone} showDot />
            <Text style={styles.storageTag}>{item.storage}</Text>
          </View>
          <Text style={[styles.name, item.reviewed && styles.nameReviewed]}>
            {item.name}
          </Text>
          <Text style={styles.metaDate}>
            {outageStats
              ? `Sin energía (guía máx. ${outageStats.maxOutageHours} h) · ${outageStats.preOutageNote}`
              : `Con energía · Caduca aprox. ${normalStats.estimatedExpiryDate}${item.purchaseDate ? ` · Compra: ${item.purchaseDate}` : ''}`}
          </Text>
        </View>
      </View>

      <View style={styles.durabilityBlock}>
        <View style={styles.durabilityBarTrack}>
          <View
            style={[
              styles.durabilityBarFill,
              { width: `${activePercent}%`, backgroundColor: barColor }
            ]}
          />
        </View>
        <Text
          style={[
            styles.remainingText,
            activeTone === 'high'
              ? styles.textHigh
              : activeTone === 'medium'
                ? styles.textMedium
                : styles.textLow
          ]}
        >
          {activeLabel}
        </Text>
      </View>

      {item.note !== '' && <Text style={styles.note}>{item.note}</Text>}

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => onToggleReviewed(item.id)}
          style={styles.actionBtn}
        >
          <Text style={styles.reviewText}>
            {item.reviewed ? '✓ Revisado' : 'Marcar revisado'}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => onRemove(item.id)}
          style={styles.actionBtn}
        >
          <Text style={styles.deleteText}>Quitar</Text>
        </Pressable>
      </View>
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
    marginBottom: theme.spacing.sm + 2
  },
  cardReviewed: {
    opacity: 0.72
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md
  },
  thumbnail: {
    width: 58,
    height: 58,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.background
  },
  placeholderThumb: {
    width: 58,
    height: 58,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.food,
    alignItems: 'center',
    justifyContent: 'center'
  },
  mainInfo: {
    flex: 1
  },
  badgesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs
  },
  storageTag: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '700'
  },
  name: {
    color: theme.colors.text,
    fontSize: theme.typography.body + 1,
    fontWeight: '700'
  },
  nameReviewed: {
    textDecorationLine: 'line-through'
  },
  metaDate: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    marginTop: 2
  },
  durabilityBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm + 2,
    marginTop: theme.spacing.md
  },
  durabilityBarTrack: {
    flex: 1,
    height: 8,
    borderRadius: 999,
    backgroundColor: theme.colors.border,
    overflow: 'hidden'
  },
  durabilityBarFill: {
    height: '100%',
    borderRadius: 999
  },
  remainingText: {
    fontSize: theme.typography.caption,
    fontWeight: '700',
    minWidth: 94,
    textAlign: 'right'
  },
  textHigh: {
    color: theme.colors.priorityHigh
  },
  textMedium: {
    color: theme.colors.priorityMedium
  },
  textLow: {
    color: theme.colors.priorityLow
  },
  note: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption + 1,
    lineHeight: 19,
    marginTop: theme.spacing.sm
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border
  },
  actionBtn: {
    paddingVertical: theme.spacing.xs
  },
  reviewText: {
    color: theme.colors.accentGreen,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  deleteText: {
    color: theme.colors.priorityHigh,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  }
});
