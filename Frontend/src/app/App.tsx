import { useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { LumiFloatingBubble } from '../components/LumiFloatingBubble';
import { OutageStatusBanner } from '../components/OutageStatusBanner';
import { Sidebar } from '../components/Sidebar';
import { AlimentosScreen } from '../features/alimentos/AlimentosScreen';
import { ComunicacionScreen } from '../features/comunicacion/ComunicacionScreen';
import { type TrackedModuleId } from '../features/dashboard/components/ModuleRingsSection';
import { DashboardScreen } from '../features/dashboard/DashboardScreen';
import { ReportesScreen } from '../features/reportes/ReportesScreen';
import { AsistenteScreen } from '../features/asistente/AsistenteScreen';
import { SaludScreen } from '../features/salud/SaludScreen';
import { SeguridadScreen } from '../features/seguridad/SeguridadScreen';
import type { HouseholdFoodItem } from '../mocks/alimentos';
import type { HomeStatusMode } from '../mocks/dashboard';
import { theme } from '../theme';
import { PrototypeProvider } from '../state/PrototypeContext';
import type { ModuleId } from '../types/module';

const initialReviewedModules: Record<TrackedModuleId, boolean> = {
  salud: false,
  alimentos: false,
  seguridad: false,
  comunicacion: false,
  reportes: false
};

export default function App() {
  const [screen, setScreen] = useState<ModuleId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mode, setMode] = useState<HomeStatusMode>('preparacion');
  const [outageStartedAt, setOutageStartedAt] = useState<Date | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [reviewedModules, setReviewedModules] =
    useState<Record<TrackedModuleId, boolean>>(initialReviewedModules);
  const [foodItems, setFoodItems] = useState<HouseholdFoodItem[]>([]);

  const handleAddFoodItem = (newItem: HouseholdFoodItem) => {
    setFoodItems(prev => [newItem, ...prev]);
  };

  const handleToggleFoodReviewed = (id: string) => {
    setFoodItems(prev =>
      prev.map(item => (item.id === id ? { ...item, reviewed: !item.reviewed } : item))
    );
  };

  const handleRemoveFoodItem = (id: string) => {
    setFoodItems(prev => prev.filter(item => item.id !== id));
  };

  const onBack = () => setScreen('dashboard');
  const onNavigate = (next: ModuleId) => {
    setScreen(next);
    setSidebarOpen(false);
    if (next !== 'dashboard' && next !== 'asistente') {
      setReviewedModules(prev => ({ ...prev, [next]: true }));
    }
  };

  const handleToggleReviewed = (id: TrackedModuleId) => {
    setReviewedModules(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleMode = () => {
    if (mode === 'preparacion') {
      setMode('apagon');
      setOutageStartedAt(new Date());
      setElapsedSeconds(0);
      setReviewedModules(initialReviewedModules);
    } else {
      setMode('preparacion');
      setOutageStartedAt(null);
      setElapsedSeconds(0);
    }
  };

  useEffect(() => {
    if (!outageStartedAt) return;
    const interval = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - outageStartedAt.getTime()) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [outageStartedAt]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (sidebarOpen) {
        setSidebarOpen(false);
        return true;
      }
      if (screen !== 'dashboard') {
        onBack();
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [screen, sidebarOpen]);

  return (
    <SafeAreaProvider>
      <PrototypeProvider>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <StatusBar barStyle="light-content" />
        <View style={styles.header}>
          <Pressable
            onPress={() => setSidebarOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Abrir menú"
            style={styles.menuButton}
          >
            <Text style={styles.menuIcon}>☰</Text>
          </Pressable>
          <View>
            <Text style={styles.brand}>Sin K'ak'</Text>
            <Text style={styles.subtitle}>Preparación ante apagones</Text>
          </View>
        </View>
        <OutageStatusBanner
          mode={mode}
          currentScreen={screen}
          outageStartedAt={outageStartedAt}
          elapsedSeconds={elapsedSeconds}
          onToggleMode={handleToggleMode}
          onNavigate={onNavigate}
        />
        <ScrollView key={screen} style={styles.scroll} contentContainerStyle={styles.content}>
          {screen === 'dashboard' && (
            <DashboardScreen
              onNavigate={onNavigate}
              mode={mode}
              outageStartedAt={outageStartedAt}
              elapsedSeconds={elapsedSeconds}
              reviewedModules={reviewedModules}
              onToggleReviewed={handleToggleReviewed}
              onToggleMode={handleToggleMode}
            />
          )}
          {screen === 'salud' && <SaludScreen onBack={onBack} />}
          {screen === 'seguridad' && <SeguridadScreen onBack={onBack} />}
          {screen === 'comunicacion' && <ComunicacionScreen onBack={onBack} />}
          {screen === 'asistente' && <AsistenteScreen onBack={onBack} onNavigate={onNavigate} />}
          {screen === 'alimentos' && (
            <AlimentosScreen
              onBack={onBack}
              items={foodItems}
              outageActive={mode === 'apagon'}
              outageElapsedSeconds={elapsedSeconds}
              onAddItem={handleAddFoodItem}
              onToggleReviewed={handleToggleFoodReviewed}
              onRemoveItem={handleRemoveFoodItem}
            />
          )}
          {screen === 'reportes' && (
            <ReportesScreen
              onBack={onBack}
              outageStartedAt={outageStartedAt}
              elapsedSeconds={elapsedSeconds}
            />
          )}
        </ScrollView>
        {screen !== 'asistente' && <LumiFloatingBubble onNavigate={onNavigate} outageActive={mode === 'apagon'} />}
        {sidebarOpen && (
          <Sidebar current={screen} onClose={() => setSidebarOpen(false)} onNavigate={onNavigate} />
        )}
      </SafeAreaView>
      </PrototypeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.navy },
  scroll: { backgroundColor: theme.colors.background },
  header: {
    backgroundColor: theme.colors.navy,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center'
  },
  menuButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm
  },
  menuIcon: { color: theme.colors.surface, fontSize: 24 },
  brand: { color: theme.colors.surface, fontSize: theme.typography.section, fontWeight: '700' },
  subtitle: {
    color: theme.colors.lavenderStrong,
    fontSize: theme.typography.caption,
    marginTop: theme.spacing.xs
  },
  content: { padding: theme.spacing.lg, paddingBottom: 96 }
});
