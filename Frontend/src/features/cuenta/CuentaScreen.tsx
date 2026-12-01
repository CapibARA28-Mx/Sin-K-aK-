import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ActionButton } from '../../components/ActionButton';
import { BackToHome } from '../../components/BackToHome';
import { StatusBadge } from '../../components/StatusBadge';
import type { UserProfile } from '../../mocks/userProfile';
import {
  signOutAccount,
  uploadProfileAvatar,
  type AuthUserSummary
} from '../../services/accountService';
import { theme } from '../../theme';

type Props = {
  onBack: () => void;
  profile: UserProfile;
  authUser: AuthUserSummary | null;
  onSignedOut: () => void;
  onSaveProfile: (next: UserProfile) => Promise<void>;
};

export function CuentaScreen({
  onBack,
  profile,
  authUser,
  onSignedOut,
  onSaveProfile
}: Props) {
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  const handleSignOut = async () => {
    setSigningOut(true);
    const result = await signOutAccount();
    setSigningOut(false);
    if (result.ok) {
      onSignedOut();
    } else {
      Alert.alert('Error al cerrar sesión', result.message);
    }
  };

  const updateField = <K extends keyof UserProfile>(field: K, value: UserProfile[K]) => {
    setDraft(prev => ({ ...prev, [field]: value }));
    setSavedNotice('');
  };

  const handlePickAvatar = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permiso necesario',
        'Necesitamos acceso a tu galería para elegir tu foto de perfil.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.75
    });

    if (result.canceled || !result.assets[0]?.uri) return;

    const pickedUri = result.assets[0].uri;
    setUploadingAvatar(true);
    try {
      const publicUrl = await uploadProfileAvatar(pickedUri, draft.avatarUrl);
      const updated: UserProfile = { ...draft, avatarUrl: publicUrl };
      setDraft(updated);
      await onSaveProfile(updated);
      setSavedNotice('✓ Foto de perfil actualizada.');
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Error de conexión';
      Alert.alert(
        'Foto guardada solo en este teléfono',
        `No se pudo subir al bucket (${reason}). Se conservará localmente.`
      );
      const updated: UserProfile = { ...draft, avatarUrl: pickedUri };
      setDraft(updated);
      await onSaveProfile(updated);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    const configured = Boolean(
      draft.titular.trim() || draft.numeroServicio.trim() || draft.direccionCompleta.trim()
    );
    const nextProfile: UserProfile = {
      ...draft,
      titular: draft.titular.trim(),
      numeroServicio: draft.numeroServicio.trim(),
      direccionCompleta: draft.direccionCompleta.trim(),
      referenciaVisual: draft.referenciaVisual.trim(),
      telefonoContacto: draft.telefonoContacto.trim(),
      perfilConfigurado: configured
    };
    await onSaveProfile(nextProfile);
    setSaving(false);
    setSavedNotice('✓ Perfil guardado y disponible para tus reportes a CFE.');
  };

  return (
    <View>
      <BackToHome onPress={onBack} />

      <View style={styles.header}>
        <Text style={styles.eyebrow}>CUENTA Y PERFIL</Text>
        <Text style={styles.title}>Mi hogar</Text>
        <Text style={styles.description}>
          Administra tu foto, sesión activa y los datos básicos de tu hogar para agilizar reportes a CFE.
        </Text>
      </View>

      <View style={styles.avatarCard}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cambiar foto de perfil"
          onPress={() => {
            void handlePickAvatar();
          }}
          style={styles.avatarWrapper}
        >
          {draft.avatarUrl ? (
            <Image source={{ uri: draft.avatarUrl }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person" size={38} color={theme.colors.navySelected} />
            </View>
          )}
          <View style={styles.cameraBadge}>
            <Ionicons name="camera" size={14} color={theme.colors.navy} />
          </View>
        </Pressable>

        <View style={styles.avatarInfo}>
          <Text style={styles.profileName}>
            {draft.titular.trim() || 'Perfil familiar'}
          </Text>
          <Text style={styles.profileEmail}>
            {authUser?.email ?? 'Sesión local'}
          </Text>
          <Pressable
            accessibilityRole="button"
            disabled={uploadingAvatar}
            onPress={() => {
              void handlePickAvatar();
            }}
            style={styles.changePhotoBtn}
          >
            <Text style={styles.changePhotoText}>
              {uploadingAvatar ? 'Subiendo foto...' : 'Cambiar foto de perfil'}
            </Text>
          </Pressable>
        </View>
      </View>

      {authUser && (
        <View style={styles.sessionCard}>
          <View style={styles.sessionHeader}>
            <Text style={styles.sectionTitle}>Sesión activa</Text>
            <StatusBadge label="Verificada" tone="low" showDot />
          </View>
          <Text style={styles.sessionEmail}>{authUser.email}</Text>
          <ActionButton
            label={signingOut ? 'Cerrando sesión...' : 'Cerrar sesión'}
            onPress={() => {
              void handleSignOut();
            }}
            disabled={signingOut}
            variant="outline"
            fullWidth
            style={styles.signOutBtn}
          />
        </View>
      )}

      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>Datos básicos del hogar</Text>
        <Text style={styles.sectionSubtitle}>
          Esta información se cargará automáticamente por defecto en el módulo de Reportes a CFE.
        </Text>

        <Text style={styles.label}>Nombre del titular</Text>
        <TextInput
          value={draft.titular}
          onChangeText={value => updateField('titular', value)}
          placeholder="Ej. María López Hernández"
          placeholderTextColor={theme.colors.textMuted}
          style={styles.input}
        />

        <Text style={styles.label}>Número de servicio / RPU (12 dígitos)</Text>
        <TextInput
          value={draft.numeroServicio}
          onChangeText={value => updateField('numeroServicio', value)}
          placeholder="Ej. 123456789012"
          placeholderTextColor={theme.colors.textMuted}
          keyboardType="number-pad"
          style={styles.input}
        />

        <Text style={styles.label}>Teléfono de contacto</Text>
        <TextInput
          value={draft.telefonoContacto}
          onChangeText={value => updateField('telefonoContacto', value)}
          placeholder="10 dígitos"
          placeholderTextColor={theme.colors.textMuted}
          keyboardType="phone-pad"
          style={styles.input}
        />

        <Text style={styles.label}>Dirección completa</Text>
        <TextInput
          value={draft.direccionCompleta}
          onChangeText={value => updateField('direccionCompleta', value)}
          placeholder="Calle, número, entre calles, colonia y C.P."
          placeholderTextColor={theme.colors.textMuted}
          multiline
          style={[styles.input, styles.multilineInput]}
        />

        <Text style={styles.label}>Referencia visual</Text>
        <TextInput
          value={draft.referenciaVisual}
          onChangeText={value => updateField('referenciaVisual', value)}
          placeholder="Ej. Casa blanca con portón gris, junto a la tienda"
          placeholderTextColor={theme.colors.textMuted}
          style={styles.input}
        />

        {savedNotice !== '' && <Text style={styles.savedNotice}>{savedNotice}</Text>}

        <ActionButton
          label={saving ? 'Guardando perfil...' : 'Guardar perfil'}
          onPress={() => {
            void handleSave();
          }}
          disabled={saving}
          fullWidth
          style={styles.saveBtn}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
  avatarCard: {
    backgroundColor: theme.colors.navy,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg
  },
  avatarWrapper: {
    position: 'relative'
  },
  avatarImage: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2,
    borderColor: theme.colors.warning
  },
  avatarPlaceholder: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: theme.colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: theme.colors.warning
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: theme.colors.warning,
    borderWidth: 2,
    borderColor: theme.colors.navy,
    alignItems: 'center',
    justifyContent: 'center'
  },
  avatarInfo: {
    flex: 1
  },
  profileName: {
    color: theme.colors.surface,
    fontSize: theme.typography.section,
    fontWeight: '700'
  },
  profileEmail: {
    color: theme.colors.lavenderStrong,
    fontSize: theme.typography.caption + 1,
    marginTop: 2
  },
  changePhotoBtn: {
    marginTop: theme.spacing.sm,
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.navySelected,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 3,
    borderRadius: 999
  },
  changePhotoText: {
    color: theme.colors.surface,
    fontSize: theme.typography.caption,
    fontWeight: '700'
  },
  sessionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.xs
  },
  sessionEmail: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    marginTop: theme.spacing.xs
  },
  signOutBtn: {
    marginTop: theme.spacing.md
  },
  formCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  sectionTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.section,
    fontWeight: '700'
  },
  sectionSubtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption + 1,
    lineHeight: 18,
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.sm
  },
  label: {
    color: theme.colors.text,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700',
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.xs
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
  multilineInput: {
    minHeight: 72,
    textAlignVertical: 'top'
  },
  savedNotice: {
    color: theme.colors.accentGreen,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700',
    marginTop: theme.spacing.md
  },
  saveBtn: {
    marginTop: theme.spacing.md
  }
});
