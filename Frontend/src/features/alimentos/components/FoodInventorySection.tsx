import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ActionButton } from '../../../components/ActionButton';
import { StatusBadge } from '../../../components/StatusBadge';
import {
  foodPriorityMeta,
  type FoodPriority,
  type FoodStorage,
  type HouseholdFoodItem
} from '../../../mocks/alimentos';
import { theme } from '../../../theme';

type PriorityFilter = 'todas' | FoodPriority;

const priorityOptions: FoodPriority[] = ['alta', 'media', 'baja'];
const storageOptions: FoodStorage[] = ['Refrigerador', 'Congelador'];

export function FoodInventorySection() {
  const [items, setItems] = useState<HouseholdFoodItem[]>([]);
  const [filter, setFilter] = useState<PriorityFilter>('todas');
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [priority, setPriority] = useState<FoodPriority>('alta');
  const [storage, setStorage] = useState<FoodStorage>('Refrigerador');

  const filteredItems =
    filter === 'todas' ? items : items.filter(item => item.priority === filter);

  const handleAddItem = () => {
    const trimmed = name.trim();
    if (!trimmed) return;

    const newItem: HouseholdFoodItem = {
      id: `food-${Date.now()}`,
      name: trimmed,
      storage,
      priority,
      note: note.trim() || 'Revisar estado al restablecer el servicio.',
      reviewed: false
    };

    setItems(prev => [newItem, ...prev]);
    setName('');
    setNote('');
  };

  const handleToggleReviewed = (id: string) => {
    setItems(prev =>
      prev.map(item => (item.id === id ? { ...item, reviewed: !item.reviewed } : item))
    );
  };

  const handleRemoveItem = (id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
  };

  return (
    <View>
      <View style={styles.formCard}>
        <Text style={styles.formTitle}>Registrar alimento del hogar</Text>
        <Text style={styles.formSubtitle}>
          Clasifica los alimentos afectados por falta de refrigeración según su prioridad de revisión.
        </Text>

        <Text style={styles.fieldLabel}>Nombre del alimento</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Ej. Queso fresco, carne molida, leche..."
          placeholderTextColor={theme.colors.textMuted}
          style={styles.input}
        />

        <Text style={styles.fieldLabel}>Ubicación</Text>
        <View style={styles.chipsRow}>
          {storageOptions.map(option => (
            <Pressable
              key={option}
              accessibilityRole="button"
              onPress={() => setStorage(option)}
              style={[styles.chip, storage === option && styles.chipSelected]}
            >
              <Text style={[styles.chipText, storage === option && styles.chipTextSelected]}>
                {option}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.fieldLabel}>Prioridad de revisión</Text>
        <View style={styles.chipsRow}>
          {priorityOptions.map(option => (
            <Pressable
              key={option}
              accessibilityRole="button"
              onPress={() => setPriority(option)}
              style={[styles.chip, priority === option && styles.chipSelected]}
            >
              <Text style={[styles.chipText, priority === option && styles.chipTextSelected]}>
                {foodPriorityMeta[option].label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.fieldLabel}>Nota opcional</Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Ej. Abierto ayer, revisar olor y temperatura"
          placeholderTextColor={theme.colors.textMuted}
          style={styles.input}
        />

        <ActionButton
          label="Agregar a la lista"
          onPress={handleAddItem}
          disabled={!name.trim()}
          fullWidth
          style={styles.submitButton}
        />
      </View>

      <Text style={styles.listHeading}>Alimentos registrados ({filteredItems.length})</Text>
      <View style={styles.filterRow}>
        {(['todas', 'alta', 'media', 'baja'] as const).map(option => (
          <Pressable
            key={option}
            accessibilityRole="button"
            onPress={() => setFilter(option)}
            style={[styles.filterPill, filter === option && styles.filterPillActive]}
          >
            <Text style={[styles.filterText, filter === option && styles.filterTextActive]}>
              {option === 'todas' ? 'Todas' : foodPriorityMeta[option].label}
            </Text>
          </Pressable>
        ))}
      </View>

      {filteredItems.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            {items.length === 0
              ? 'Aún no has registrado alimentos. Agrega arriba los perecederos de tu hogar para organizarlos por prioridad.'
              : 'No hay alimentos registrados en esta prioridad.'}
          </Text>
        </View>
      ) : (
        filteredItems.map(item => {
          const meta = foodPriorityMeta[item.priority];
          return (
            <View
              key={item.id}
              style={[styles.itemCard, item.reviewed && styles.itemReviewed]}
            >
              <View style={styles.itemTop}>
                <StatusBadge label={meta.badgeLabel} tone={meta.tone} showDot />
                <Text style={styles.storageTag}>{item.storage}</Text>
              </View>
              <Text style={[styles.itemName, item.reviewed && styles.itemNameReviewed]}>
                {item.name}
              </Text>
              <Text style={styles.itemNote}>{item.note}</Text>

              <View style={styles.itemActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => handleToggleReviewed(item.id)}
                  style={styles.itemActionButton}
                >
                  <Text style={styles.reviewActionText}>
                    {item.reviewed ? '✓ Revisado' : 'Marcar revisado'}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => handleRemoveItem(item.id)}
                  style={styles.itemActionButton}
                >
                  <Text style={styles.deleteActionText}>Quitar</Text>
                </Pressable>
              </View>
            </View>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  formCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg
  },
  formTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.section,
    fontWeight: '700'
  },
  formSubtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption + 1,
    lineHeight: 18,
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.md
  },
  fieldLabel: {
    color: theme.colors.text,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700',
    marginBottom: theme.spacing.xs,
    marginTop: theme.spacing.sm
  },
  input: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 2,
    color: theme.colors.text,
    fontSize: theme.typography.body
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm
  },
  chip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background
  },
  chipSelected: {
    backgroundColor: theme.colors.navy,
    borderColor: theme.colors.navy
  },
  chipText: {
    color: theme.colors.text,
    fontSize: theme.typography.caption + 1,
    fontWeight: '600'
  },
  chipTextSelected: {
    color: theme.colors.surface
  },
  submitButton: {
    marginTop: theme.spacing.md
  },
  listHeading: {
    color: theme.colors.text,
    fontSize: theme.typography.section,
    fontWeight: '700',
    marginBottom: theme.spacing.sm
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
  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center'
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body
  },
  itemCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.sm
  },
  itemReviewed: {
    opacity: 0.72
  },
  itemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm
  },
  storageTag: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '700'
  },
  itemName: {
    color: theme.colors.text,
    fontSize: theme.typography.body + 1,
    fontWeight: '700'
  },
  itemNameReviewed: {
    textDecorationLine: 'line-through'
  },
  itemNote: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    lineHeight: 20,
    marginTop: theme.spacing.xs
  },
  itemActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border
  },
  itemActionButton: {
    paddingVertical: theme.spacing.xs
  },
  reviewActionText: {
    color: theme.colors.accentGreen,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  deleteActionText: {
    color: theme.colors.priorityHigh,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  }
});
