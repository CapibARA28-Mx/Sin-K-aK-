import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, BackHandler, Image, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { Session } from '@supabase/supabase-js';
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
import type { Exchange } from '../features/asistente/AsistenteScreen';
import { SaludScreen } from '../features/salud/SaludScreen';
import { SeguridadScreen } from '../features/seguridad/SeguridadScreen';
import { deleteImageFromBucket } from '../lib/supabase';
import type { HouseholdFoodItem } from '../mocks/alimentos';
import type { OutageReportForm } from '../mocks/reportes';
import { defaultUserProfile, type UserProfile } from '../mocks/userProfile';
import {
  loadLocalUserProfile,
  loadRemoteProfileForUser,
  saveLocalUserProfile,
  syncUserProfileToSupabase,
  type AuthUserSummary
} from '../services/accountService';
import { cleanupLongExpiredFoodImages } from '../services/supabaseSync';
import { theme } from '../theme';
import { PrototypeProvider, usePrototypeData } from '../state/PrototypeContext';
import { supabase } from '../services/supabase';
import { initialReviewedModules } from '../state/appData';
import { usePersistedAppData } from '../state/usePersistedAppData';
import type { ModuleId } from '../types/module';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let active = true;
    const fallbackTimer = setTimeout(() => {
      if (active) setAuthReady(true);
    }, 5000);

    void supabase.auth.getSession().then(({ data }) => {
      if (active) {
        clearTimeout(fallbackTimer);
        setSession(data.session);
        setAuthReady(true);
      }
    }).catch(() => {
      if (active) {
        clearTimeout(fallbackTimer);
        setAuthReady(true);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      if (active) {
        clearTimeout(fallbackTimer);
        setSession(next);
        setAuthReady(true);
      }
    });

    return () => {
      active = false;
      clearTimeout(fallbackTimer);
      subscription.unsubscribe();
    };
  }, []);

  const handleAuthenticated = () => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) setSession(data.session);
    });
  };

  return (
    <SafeAreaProvider>
      {!authReady ? (
        <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
          <StatusBar barStyle="light-content" />
          <View style={styles.loading}>
            <ActivityIndicator color={theme.colors.surface} size="large" />
            <Text style={styles.loadingText}>Iniciando Sin K'ak'…</Text>
          </View>
        </SafeAreaView>
      ) : session ? (
        <SignedInApp
          key={session.user.id}
          userId={session.user.id}
          email={session.user.email ?? ''}
        />
      ) : (
        <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
          <StatusBar barStyle="light-content" />
          <AuthGateScreen onAuthenticated={handleAuthenticated} />
        </SafeAreaView>
      )}
    </SafeAreaProvider>
  );
}

function SyncStatus({ importPreviousData, appSyncError, appSyncNow }: {
  importPreviousData: () => Promise<boolean>;
  appSyncError: boolean;
  appSyncNow: () => Promise<void>;
}) {
  const { syncError, syncNow, legacyAvailable, importLegacy } = usePrototypeData();
  function confirmImport() {
    Alert.alert('Importar datos de este teléfono', 'Se copiarán los contactos, fichas de salud, recursos y otros datos guardados antes de iniciar sesión a esta cuenta. Comprueba que sea tu cuenta.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Importar', onPress: () => { void (async () => {
        const appDataOk = await importPreviousData();
        if (!appDataOk) {
          Alert.alert('No se pudo importar', 'Los datos anteriores permanecen en el teléfono. Inténtalo de nuevo.');
          return;
        }
        const modulesOk = await importLegacy();
        if (!modulesOk) Alert.alert('Importación incompleta', 'Los datos anteriores permanecen en el teléfono. Inténtalo de nuevo.');
      })(); } }
    ]);
  }
  if (!syncError && !appSyncError && !legacyAvailable) return null;
  return <View style={styles.syncBanner}>
    {(syncError || appSyncError) && <Pressable accessibilityRole="button" onPress={() => { void syncNow(); void appSyncNow(); }}><Text style={styles.syncText}>Sincronización pendiente. Revisa internet y la migración de Supabase; toca para reintentar.</Text></Pressable>}
    {legacyAvailable && <Pressable accessibilityRole="button" onPress={confirmImport}><Text style={styles.syncText}>Hay datos anteriores en este teléfono. Toca para importarlos a tu cuenta.</Text></Pressable>}
  </View>;
}

function SignedInApp({ userId, email }: { userId: string; email: string }) {
  const { data, setData, loaded, loadError, syncError: appSyncError, syncNow: appSyncNow, retryLoad, importPreviousData } = usePersistedAppData(userId);
  const { mode, reviewedModules, foodItems, reportForm } = data;
  const outageStartedAt = useMemo(
    () => data.outageStartedAt ? new Date(data.outageStartedAt) : null,
    [data.outageStartedAt]
  );
  const [screen, setScreen] = useState<ModuleId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lumiExchanges, setLumiExchanges] = useState<Exchange[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [userProfile, setUserProfile] = useState<UserProfile>(defaultUserProfile);
  const authUser = useMemo<AuthUserSummary>(() => ({ id: userId, email }), [userId, email]);
  const expiredCleanupRan = useRef(false);

  useEffect(() => {
    let active = true;
    void loadLocalUserProfile().then(saved => {
      if (!active) return;
      setUserProfile(saved);
      void loadRemoteProfileForUser(authUser).then(remote => {
        if (!active) return;
        if (remote && remote.perfilConfigurado) {
          setUserProfile(remote);
          void saveLocalUserProfile(remote);
        } else if (saved.perfilConfigurado) {
          void syncUserProfileToSupabase(saved, authUser);
        }
      });
    });
    return () => {
      active = false;
    };
  }, [authUser]);

  const handleSignedOut = () => {
    setScreen('dashboard');
    setSidebarOpen(false);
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
      <PrototypeProvider userId={userId}>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <StatusBar barStyle="light-content" />
        {!loaded ? (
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
        <SyncStatus importPreviousData={importPreviousData} appSyncError={appSyncError} appSyncNow={appSyncNow} />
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
          {screen === 'asistente' && <AsistenteScreen onBack={onBack} onNavigate={onNavigate} exchanges={lumiExchanges} setExchanges={setLumiExchanges} />}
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
          {screen === 'cuenta' && (
            <CuentaScreen
              onBack={onBack}
              profile={userProfile}
              authUser={authUser}
              onSignedOut={handleSignedOut}
              onSaveProfile={handleSaveProfile}
            />
          )}
        </ScrollView>
        {screen !== 'asistente' && (
          <LumiFloatingBubble
            onNavigate={onNavigate}
            outageActive={mode === 'apagon'}
            exchanges={lumiExchanges}
            setExchanges={setLumiExchanges}
          />
        )}
        {sidebarOpen && (
          <Sidebar current={screen} email={email} onClose={() => setSidebarOpen(false)} onNavigate={onNavigate} onSignOut={() => { void supabase.auth.signOut(); }} />
        )}
        </>}
      </SafeAreaView>
      </PrototypeProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.navy },
  loading: { flex: 1, backgroundColor: theme.colors.navy, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.lg },
  loadingText: { color: theme.colors.surface, fontSize: theme.typography.body, marginTop: theme.spacing.md, textAlign: 'center' },
  retryButton: { marginTop: theme.spacing.md, padding: theme.spacing.md, borderWidth: 1, borderColor: theme.colors.surface, borderRadius: theme.radius.sm },
  syncBanner: { backgroundColor: theme.colors.lavender, paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm, gap: theme.spacing.xs },
  syncText: { color: theme.colors.navy, fontSize: theme.typography.caption, fontWeight: '600' },
  scroll: { flex: 1, backgroundColor: theme.colors.background },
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
