import { useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Sidebar } from '../components/Sidebar';
import { DashboardScreen } from '../features/dashboard/DashboardScreen';
import { SaludScreen } from '../features/salud/SaludScreen';
import { SeguridadScreen } from '../features/seguridad/SeguridadScreen';
import { ComunicacionScreen } from '../features/comunicacion/ComunicacionScreen';
import { AlimentosScreen } from '../features/alimentos/AlimentosScreen';
import { ReportesScreen } from '../features/reportes/ReportesScreen';
import { theme } from '../theme';
import { PrototypeProvider } from '../state/PrototypeContext';
import type { ModuleId } from '../types/module';

export default function App() {
  const [screen, setScreen] = useState<ModuleId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const onBack = () => setScreen('dashboard');
  const onNavigate = (next: ModuleId) => { setScreen(next); setSidebarOpen(false); };

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (sidebarOpen) { setSidebarOpen(false); return true; }
      if (screen !== 'dashboard') { onBack(); return true; }
      return false;
    });
    return () => subscription.remove();
  }, [screen, sidebarOpen]);

  return <SafeAreaProvider><PrototypeProvider><SafeAreaView style={styles.root} edges={['top', 'bottom']}>
    <StatusBar barStyle="light-content" />
    <View style={styles.header}>
      <Pressable onPress={() => setSidebarOpen(true)} accessibilityRole="button" accessibilityLabel="Abrir menú" style={styles.menuButton}><Text style={styles.menuIcon}>☰</Text></Pressable>
      <View><Text style={styles.brand}>Sin K'ak'</Text><Text style={styles.subtitle}>Preparación ante apagones</Text></View>
    </View>
    <ScrollView key={screen} style={styles.scroll} contentContainerStyle={styles.content}>
      {screen === 'dashboard' && <DashboardScreen onNavigate={onNavigate} />}
      {screen === 'salud' && <SaludScreen onBack={onBack} />}
      {screen === 'seguridad' && <SeguridadScreen onBack={onBack} />}
      {screen === 'comunicacion' && <ComunicacionScreen onBack={onBack} />}
      {screen === 'alimentos' && <AlimentosScreen onBack={onBack} />}
      {screen === 'reportes' && <ReportesScreen onBack={onBack} />}
    </ScrollView>
    {sidebarOpen && <Sidebar current={screen} onClose={() => setSidebarOpen(false)} onNavigate={onNavigate} />}
  </SafeAreaView></PrototypeProvider></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.navy },
  scroll: { backgroundColor: theme.colors.background },
  header: { backgroundColor: theme.colors.navy, paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm, flexDirection: 'row', alignItems: 'center' },
  menuButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: theme.spacing.sm },
  menuIcon: { color: theme.colors.surface, fontSize: 24 },
  brand: { color: theme.colors.surface, fontSize: theme.typography.section, fontWeight: '700' },
  subtitle: { color: theme.colors.lavenderStrong, fontSize: theme.typography.caption, marginTop: theme.spacing.xs },
  content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xl }
});
