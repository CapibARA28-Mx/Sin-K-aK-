import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { HouseholdFoodItem } from '../../mocks/alimentos';
import { theme } from '../../theme';
import { FoodGuideList } from './components/FoodGuideList';
import { FoodInventorySection } from './components/FoodInventorySection';

type AlimentosTab = 'guia' | 'inventario';

type Props = {
  onBack: () => void;
  items: HouseholdFoodItem[];
  outageActive: boolean;
  outageElapsedSeconds: number;
  onAddItem: (item: HouseholdFoodItem) => void;
  onToggleReviewed: (id: string) => void;
  onRemoveItem: (id: string) => void;
};

export function AlimentosScreen({
  onBack,
  items,
  outageActive,
  outageElapsedSeconds,
  onAddItem,
  onToggleReviewed,
  onRemoveItem
}: Props) {
  const [activeTab, setActiveTab] = useState<AlimentosTab>('inventario');

  return (
    <View>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
        <Text style={styles.backText}>← Volver al inicio</Text>
      </Pressable>

      <View style={styles.header}>
        <Text style={styles.eyebrow}>CONSERVACIÓN SEGURA</Text>
        <Text style={styles.title}>Alimentos</Text>
        <Text style={styles.description}>
          Organiza tus alimentos por prioridad de revisión y consulta recomendaciones confiables.
        </Text>
      </View>

      <View style={styles.tabs}>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'inventario' }}
          onPress={() => setActiveTab('inventario')}
          style={[styles.tab, activeTab === 'inventario' && styles.tabActive]}
        >
          <Text style={[styles.tabText, activeTab === 'inventario' && styles.tabTextActive]}>
            Mis alimentos
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'guia' }}
          onPress={() => setActiveTab('guia')}
          style={[styles.tab, activeTab === 'guia' && styles.tabActive]}
        >
          <Text style={[styles.tabText, activeTab === 'guia' && styles.tabTextActive]}>
            Guía confiable
          </Text>
        </Pressable>
      </View>

      {activeTab === 'inventario' ? (
        <FoodInventorySection
          items={items}
          outageActive={outageActive}
          outageElapsedSeconds={outageElapsedSeconds}
          onAddItem={onAddItem}
          onToggleReviewed={onToggleReviewed}
          onRemoveItem={onRemoveItem}
        />
      ) : (
        <FoodGuideList />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: theme.spacing.xs,
    marginBottom: theme.spacing.sm
  },
  backText: {
    color: theme.colors.accentGreen,
    fontSize: theme.typography.body,
    fontWeight: '700'
  },
  header: {
    marginBottom: theme.spacing.lg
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
  tabs: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg
  },
  tab: {
    flex: 1,
    paddingVertical: theme.spacing.sm + 2,
    borderRadius: theme.radius.sm,
    alignItems: 'center'
  },
  tabActive: {
    backgroundColor: theme.colors.navy
  },
  tabText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    fontWeight: '700'
  },
  tabTextActive: {
    color: theme.colors.surface
  }
});
