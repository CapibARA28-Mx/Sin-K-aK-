import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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

export function FoodInventorySection() {
  const [items, setItems] = useState<HouseholdFoodItem[]>([]);
  const [filter, setFilter] = useState<PriorityFilter>('todas');
  const [modalVisible, setModalVisible] = useState(false);

  const handleAddItem = (newItem: HouseholdFoodItem) => {
    setItems(prev => [newItem, ...prev]);
  };

  const handleToggleReviewed = (id: string) => {
    setItems(prev =>
      prev.map(item => (item.id === id ? { ...item, reviewed: !item.reviewed } : item))
    );
  };

  const handleRemoveItem = (id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
  };

  const filteredItems =
    filter === 'todas' ? items : items.filter(item => item.priority === filter);

  return (
    <View>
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
                onToggleReviewed={handleToggleReviewed}
                onRemove={handleRemoveItem}
              />
            ))
          )}
        </View>
      )}

      <AddFoodModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSave={handleAddItem}
      />
    </View>
  );
}

const styles = StyleSheet.create({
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
