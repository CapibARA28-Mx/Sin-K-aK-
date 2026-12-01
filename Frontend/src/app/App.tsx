import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, BackHandler, Image, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { BrandLogo } from '../components/BrandLogo';
import { LumiFloatingBubble } from '../components/LumiFloatingBubble';
import { OutageStatusBanner } from '../components/OutageStatusBanner';
import { Sidebar } from '../components/Sidebar';
import { AlimentosScreen } from '../features/alimentos/AlimentosScreen';
import { ComunicacionScreen } from '../features/comunicacion/ComunicacionScreen';
import { AuthGateScreen } from '../features/cuenta/AuthGateScreen';
import { CuentaScreen } from '../features/cuenta/CuentaScreen';
import { type TrackedModuleId } from '../features/dashboard/components/ModuleRingsSection';
import { DashboardScreen } from '../features/dashboard/DashboardScreen';
import { ReportesScreen } from '../features/reportes/ReportesScreen';
import { AsistenteScreen } from '../features/asistente/AsistenteScreen';
import { SaludScreen } from '../features/salud/SaludScreen';
import { SeguridadScreen } from '../features/seguridad/SeguridadScreen';
import { deleteImageFromBucket, isSupabaseConfigured } from '../lib/supabase';
import type { HouseholdFoodItem } from '../mocks/alimentos';
import type { OutageReportForm } from '../mocks/reportes';
import { defaultUserProfile, type UserProfile } from '../mocks/userProfile';
import {
  getCurrentAuthUser,
  loadLocalUserProfile,
  loadRemoteProfileForUser,
  saveLocalUserProfile,
  subscribeAuthChanges,
  syncUserProfileToSupabase,
  type AuthUserSummary
} from '../services/accountService';
import { cleanupLongExpiredFoodImages } from '../services/supabaseSync';
import { theme } from '../theme';
import { PrototypeProvider } from '../state/PrototypeContext';
import { initialReviewedModules } from '../state/appData';
import { usePersistedAppData } from '../state/usePersistedAppData';
import type { ModuleId } from '../types/module';

export default function App() {
  const { data, setData, loaded, loadError, retryLoad } = usePersistedAppData();
  const { mode, reviewedModules, foodItems, reportForm } = data;
  const outageStartedAt = useMemo(
    () => data.outageStartedAt ? new Date(data.outageStartedAt) : null,
    [data.outageStartedAt]
  );
  const [screen, setScreen] = useState<ModuleId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [userProfile, setUserProfile] = useState<UserProfile>(defaultUserProfile);
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [authChecked, setAuthChecked] = useState(!isSupabaseConfigured);
  const expiredCleanupRan = useRef(false);

  useEffect(() => {
    let active = true;
    void loadLocalUserProfile().then(saved => {
      if (active) setUserProfile(saved);
    });
    void getCurrentAuthUser().then(user => {
      if (!active) return;
      setAuthUser(user);
      setAuthChecked(true);
    });
    const unsubscribe = subscribeAuthChanges(user => {
      if (!active) return;
      setAuthUser(user);
      setAuthChecked(true);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const handleAuthChanged = (nextUser: AuthUserSummary | null) => {
    setAuthUser(nextUser);
    if (!nextUser) {
      setScreen('dashboard');
      setSidebarOpen(false);
      return;
    }
    void loadRemoteProfileForUser(nextUser).then(remote => {
      if (remote && remote.perfilConfigurado) {
        setUserProfile(remote);
        void saveLocalUserProfile(remote);
      } else {
        void syncUserProfileToSupabase(userProfile, nextUser);
      }
    });
  };

  const handleSaveProfile = async (next: UserProfile) => {
    setUserProfile(next);
    await saveLocalUserProfile(next);
    void syncUserProfileToSupabase(next, authUser);
  };

  const handleAddFoodItem = (newItem: HouseholdFoodItem) => {
    setData(prev => ({ ...prev, foodItems: [newItem, ...prev.foodItems] }));
  };

  const handleToggleFoodReviewed = (id: string) => {
    setData(prev => ({ ...prev, foodItems: prev.foodItems.map(item =>
      item.id === id ? { ...item, reviewed: !item.reviewed } : item
    ) }));
  };

  const handleRemoveFoodItem = (id: string) => {
    const target = foodItems.find(item => item.id === id);
    if (target?.imageUrl) {
      void deleteImageFromBucket(target.imageUrl);
    }
    setData(prev => ({ ...prev, foodItems: prev.foodItems.filter(item => item.id !== id) }));
  };

  useEffect(() => {
    if (!loaded || expiredCleanupRan.current) return;
    expiredCleanupRan.current = true;
    void cleanupLongExpiredFoodImages(foodItems).then(({ cleanedIds }) => {
      if (cleanedIds.length === 0) return;
      const cleanedSet = new Set(cleanedIds);
      setData(prev => ({
        ...prev,
        foodItems: prev.foodItems.map(item =>
          cleanedSet.has(item.id) ? { ...item, imageUrl: undefined } : item
        )
      }));
    });
  }, [loaded, foodItems, setData]);

  const handleChangeReportForm = (next: OutageReportForm) => {
    setData(prev => ({ ...prev, reportForm: next }));
  };

  const onBack = () => setScreen('dashboard');
  const onNavigate = (next: ModuleId) => {
    setScreen(next);
    setSidebarOpen(false);
    if (next !== 'dashboard' && next !== 'asistente' && next !== 'cuenta') {
      setData(prev => ({ ...prev, reviewedModules: { ...prev.reviewedModules, [next]: true } }));
    }
  };

  const handleToggleReviewed = (id: TrackedModuleId) => {
    setData(prev => ({ ...prev, reviewedModules: { ...prev.reviewedModules, [id]: !prev.reviewedModules[id] } }));
  };

  const handleToggleMode = () => {
    if (mode === 'preparacion') {
      setData(prev => ({ ...prev, mode: 'apagon', outageStartedAt: new Date().toISOString(), reviewedModules: initialReviewedModules }));
      setElapsedSeconds(0);
    } else {
      setData(prev => ({ ...prev, mode: 'preparacion', outageStartedAt: null }));
      setElapsedSeconds(0);
    }
  };

  useEffect(() => {
    if (!outageStartedAt) { setElapsedSeconds(0); return; }
    const refreshElapsed = () => setElapsedSeconds(Math.max(0, Math.floor((Date.now() - outageStartedAt.getTime()) / 1000)));
    refreshElapsed();
    const interval = setInterval(refreshElapsed, 1000);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refreshElapsed();
    });
    return () => { clearInterval(interval); subscription.remove(); };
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
        {!loaded || !authChecked ? (
          <View style={styles.loading}>
            {loadError ? (
              <>
                <Text style={styles.loadingText}>No se pudieron abrir los datos guardados.</Text>
                <Pressable accessibilityRole="button" onPress={retryLoad} style={styles.retryButton}>
                  <Text style={styles.loadingText}>Reintentar</Text>
                </Pressable>
              </>
            ) : (
              <><ActivityIndicator color={theme.colors.surface} /><Text style={styles.loadingText}>Cargando datos guardados…</Text></>
            )}
          </View>
        ) : isSupabaseConfigured && !authUser ? (
          <AuthGateScreen onAuthenticated={handleAuthChanged} />
        ) : <>
        <View style={styles.header}>
          <Pressable
            onPress={() => setSidebarOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Abrir menú"
            style={styles.menuButton}
          >
            <Text style={styles.menuIcon}>☰</Text>
          </Pressable>
          <View style={styles.brandRow}>
            <BrandLogo size={48} />
            <View style={styles.brandText}>
              <Text style={styles.brand}>Sin K'ak'</Text>
              <Text style={styles.subtitle} numberOfLines={1}>Preparación ante apagones</Text>
            </View>
          </View>
          <Pressable
            onPress={() => onNavigate('cuenta')}
            accessibilityRole="button"
            accessibilityLabel="Abrir cuenta y perfil"
            style={[styles.profileBtn, screen === 'cuenta' && styles.profileBtnActive]}
          >
            {userProfile.avatarUrl ? (
              <Image source={{ uri: userProfile.avatarUrl }} style={styles.profileAvatar} />
            ) : (
              <Ionicons name="person" size={20} color={theme.colors.lavender} />
            )}
            {authUser && <View style={styles.sessionDot} />}
          </Pressable>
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
              userProfile={userProfile}
            />
          )}
          {screen === 'salud' && <SaludScreen onBack={onBack} />}
          {screen === 'seguridad' && <SeguridadScreen onBack={onBack} />}
          {screen === 'comunicacion' && <ComunicacionScreen onBack={onBack} />}
          {screen === 'asistente' && <AsistenteScreen onBack={onBack} onNavigate={onNavigate} />}
          {screen === 'cuenta' && (
            <CuentaScreen
              onBack={onBack}
              profile={userProfile}
              authUser={authUser}
              onSignedOut={() => handleAuthChanged(null)}
              onSaveProfile={handleSaveProfile}
            />
          )}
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
              savedForm={reportForm}
              onChangeSavedForm={handleChangeReportForm}
              userProfile={userProfile}
            />
          )}
        </ScrollView>
        {screen !== 'asistente' && <LumiFloatingBubble onNavigate={onNavigate} outageActive={mode === 'apagon'} />}
        {sidebarOpen && (
          <Sidebar current={screen} onClose={() => setSidebarOpen(false)} onNavigate={onNavigate} />
        )}
        </>}
      </SafeAreaView>
      </PrototypeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.navy },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.lg },
  loadingText: { color: theme.colors.surface, fontSize: theme.typography.body, marginTop: theme.spacing.md, textAlign: 'center' },
  retryButton: { marginTop: theme.spacing.md, padding: theme.spacing.md, borderWidth: 1, borderColor: theme.colors.surface, borderRadius: theme.radius.sm },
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
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, flex: 1 },
  brandText: { flexShrink: 1 },
  menuIcon: { color: theme.colors.surface, fontSize: 24 },
  brand: { color: theme.colors.surface, fontSize: theme.typography.section, fontWeight: '700' },
  subtitle: {
    color: theme.colors.lavenderStrong,
    fontSize: theme.typography.caption,
    marginTop: theme.spacing.xs
  },
  profileBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.navySelected,
    borderWidth: 1.5,
    borderColor: theme.colors.navyBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: theme.spacing.sm,
    position: 'relative'
  },
  profileBtnActive: {
    borderColor: theme.colors.warning
  },
  profileAvatar: {
    width: 37,
    height: 37,
    borderRadius: 19
  },
  sessionDot: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: theme.colors.priorityLow,
    borderWidth: 2,
    borderColor: theme.colors.navy
  },
  content: { padding: theme.spacing.lg, paddingBottom: 96 }
});
