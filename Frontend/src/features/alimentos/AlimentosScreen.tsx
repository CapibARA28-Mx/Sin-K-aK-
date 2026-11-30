import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ModuleHero } from '../../components/ModuleHero';
import { foodGuideSections } from '../../mocks/alimentos';
import { theme } from '../../theme';
import { FoodGuideList } from './components/FoodGuideList';
import { FoodInventorySection } from './components/FoodInventorySection';

type AlimentosTab = 'guia' | 'inventario';

export function AlimentosScreen({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<AlimentosTab>('guia');

  return (
    <View>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
        <Text style={styles.backText}>← Volver al inicio</Text>
      </Pressable>

      <ModuleHero
        eyebrow="Conservación segura"
        title="Protege tus alimentos"
        description="Consulta recomendaciones confiables antes de consumir o desechar alimentos."
        actionLabel={activeTab === 'guia' ? 'Organizar mis alimentos →' : 'Ver guía confiable →'}
        onActionPress={() => setActiveTab(prev => (prev === 'guia' ? 'inventario' : 'guia'))}
        highlightsTitle="En este módulo"
        highlights={foodGuideSections.map(section => section.title)}
      />

      <View style={styles.tabs}>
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
      </View>

      {activeTab === 'guia' ? <FoodGuideList /> : <FoodInventorySection />}
    </View>
  );
}

const styles = StyleSheet.create({
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: theme.spacing.xs,
    marginBottom: theme.spacing.md
  },
  backText: {
    color: theme.colors.accentGreen,
    fontSize: theme.typography.body,
    fontWeight: '700'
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
