import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '../../../components/ActionButton';
import {
  foodPriorityMeta,
  type FoodPriority,
  type HouseholdFoodItem
} from '../../../mocks/alimentos';
import { theme } from '../../../theme';
import { AddFoodModal } from './AddFoodModal';
import { FoodItemCard } from './FoodItemCard';

type PriorityFilter = 'todas' | FoodPriority;

type Props = {
  items: HouseholdFoodItem[];
  outageActive: boolean;
  outageElapsedSeconds: number;
  onAddItem: (item: HouseholdFoodItem) => void;
  onToggleReviewed: (id: string) => void;
  onRemoveItem: (id: string) => void;
};

export function FoodInventorySection({
  items,
  outageActive,
  outageElapsedSeconds,
  onAddItem,
  onToggleReviewed,
  onRemoveItem
}: Props) {
  const [filter, setFilter] = useState<PriorityFilter>('todas');
  const [modalVisible, setModalVisible] = useState(false);
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    const refreshDate = () => setToday(new Date());
    const interval = setInterval(refreshDate, 60_000);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refreshDate();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, []);

  const filteredItems =
    filter === 'todas' ? items : items.filter(item => item.priority === filter);

  return (
    <View>
      {outageActive && items.length > 0 && (
        <View style={styles.outageNotice}>
          <Text style={styles.outageNoticeTitle}>Revisión durante el apagón</Text>
          <Text style={styles.outageNoticeText}>
            Los tiempos indican cuándo revisar la temperatura de los alimentos si las puertas permanecieron cerradas. No indican que un alimento sea seguro para consumir.
          </Text>
        </View>
      )}

      {items.length === 0 ? (
        <View style={styles.emptyHero}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="restaurant-outline" size={30} color={theme.colors.navy} />
          </View>
          <Text style={styles.emptyTitle}>Sin alimentos registrados</Text>
          <Text style={styles.emptySubtitle}>
            Agrega los alimentos de tu refrigerador o congelador para ver su barra de durabilidad y prioridad de revisión.
          </Text>
          <ActionButton
            label="+ Agregar alimento"
            onPress={() => setModalVisible(true)}
            style={styles.centeredAddBtn}
          />
        </View>
      ) : (
        <View>
          <View style={styles.listHeaderRow}>
            <Text style={styles.listHeading}>
              Tus alimentos ({filteredItems.length})
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setModalVisible(true)}
              style={styles.addSmallBtn}
            >
              <Text style={styles.addSmallText}>+ Agregar</Text>
            </Pressable>
          </View>

          <View style={styles.filterRow}>
            {(['todas', 'alta', 'media', 'baja'] as const).map(option => (
              <Pressable
                key={option}
                accessibilityRole="button"
                onPress={() => setFilter(option)}
                style={[styles.filterPill, filter === option && styles.filterPillActive]}
              >
                <Text
                  style={[styles.filterText, filter === option && styles.filterTextActive]}
                >
                  {option === 'todas' ? 'Todas' : foodPriorityMeta[option].label}
                </Text>
              </Pressable>
            ))}
          </View>

          {filteredItems.length === 0 ? (
            <View style={styles.emptyFilterCard}>
              <Text style={styles.emptyFilterText}>
                No hay alimentos registrados en esta prioridad.
              </Text>
            </View>
          ) : (
            filteredItems.map(item => (
              <FoodItemCard
                key={item.id}
                item={item}
                today={today}
                outageActive={outageActive}
                outageElapsedSeconds={outageElapsedSeconds}
                onToggleReviewed={onToggleReviewed}
                onRemove={onRemoveItem}
              />
            ))
          )}
        </View>
      )}

      <AddFoodModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSave={onAddItem}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  outageNotice: {
    backgroundColor: theme.colors.food,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.warning,
    marginBottom: theme.spacing.md
  },
  outageNoticeTitle: {
    color: theme.colors.navy,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  outageNoticeText: {
    color: theme.colors.text,
    fontSize: theme.typography.caption + 1,
    lineHeight: 18,
    marginTop: 2
  },
  emptyHero: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    paddingVertical: theme.spacing.xl + 8,
    paddingHorizontal: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center'
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: theme.colors.food,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md
  },
  emptyTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.section,
    fontWeight: '700',
    textAlign: 'center'
  },
  emptySubtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.lg
  },
  centeredAddBtn: {
    alignSelf: 'center'
  },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm
  },
  listHeading: {
    color: theme.colors.text,
    fontSize: theme.typography.section,
    fontWeight: '700'
  },
  addSmallBtn: {
    backgroundColor: theme.colors.warning,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.sm
  },
  addSmallText: {
    color: theme.colors.navy,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md
  },
  filterPill: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface
  },
  filterPillActive: {
    backgroundColor: theme.colors.navySelected,
    borderColor: theme.colors.navySelected
  },
  filterText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  filterTextActive: {
    color: theme.colors.surface
  },
  emptyFilterCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center'
  },
  emptyFilterText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    textAlign: 'center'
  }
});
