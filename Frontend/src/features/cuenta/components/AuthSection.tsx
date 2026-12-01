import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ActionButton } from '../../../components/ActionButton';
import { StatusBadge } from '../../../components/StatusBadge';
import {
  signInWithEmail,
  signOutAccount,
  signUpWithEmail,
  type AuthUserSummary
} from '../../../services/accountService';
import { theme } from '../../../theme';

type AuthMode = 'login' | 'register';

type Props = {
  authUser: AuthUserSummary | null;
  onAuthChanged: (user: AuthUserSummary | null) => void;
};

export function AuthSection({ authUser, onAuthChanged }: Props) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; isError: boolean } | null>(null);

  const handleSubmit = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || password.length < 6) {
      setFeedback({
        text: 'Ingresa un correo válido y una contraseña de al menos 6 caracteres.',
        isError: true
      });
      return;
    }

    setLoading(true);
    setFeedback(null);

    const result =
      mode === 'login'
        ? await signInWithEmail(cleanEmail, password)
        : await signUpWithEmail(cleanEmail, password);

    setLoading(false);
    setFeedback({ text: result.message, isError: !result.ok });

    if (result.ok) {
      setPassword('');
      if (result.user) {
        onAuthChanged(result.user);
      }
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    const result = await signOutAccount();
    setLoading(false);
    setFeedback({ text: result.message, isError: !result.ok });
    if (result.ok) {
      onAuthChanged(null);
    }
  };

  if (authUser) {
    return (
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Cuenta vinculada</Text>
          <StatusBadge label="Sesión activa" tone="low" showDot />
        </View>
        <Text style={styles.emailText}>{authUser.email}</Text>
        <Text style={styles.subtitle}>
          Tu perfil del hogar se respalda automáticamente con tu cuenta en Supabase.
        </Text>
        {feedback && (
          <Text style={[styles.feedback, feedback.isError && styles.feedbackError]}>
            {feedback.text}
          </Text>
        )}
        <ActionButton
          label={loading ? 'Cerrando sesión...' : 'Cerrar sesión'}
          onPress={() => {
            void handleSignOut();
          }}
          disabled={loading}
          variant="outline"
          fullWidth
          style={styles.submitBtn}
        />
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Acceso a tu cuenta</Text>
        <StatusBadge label="Opcional" tone="info" />
      </View>
      <Text style={styles.subtitle}>
        Inicia sesión o crea una cuenta para respaldar y recuperar tu perfil familiar en otros dispositivos.
      </Text>

      <View style={styles.modeSwitch}>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: mode === 'login' }}
          onPress={() => {
            setMode('login');
            setFeedback(null);
          }}
          style={[styles.modeTab, mode === 'login' && styles.modeTabActive]}
        >
          <Text style={[styles.modeText, mode === 'login' && styles.modeTextActive]}>
            Iniciar sesión
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: mode === 'register' }}
          onPress={() => {
            setMode('register');
            setFeedback(null);
          }}
          style={[styles.modeTab, mode === 'register' && styles.modeTabActive]}
        >
          <Text style={[styles.modeText, mode === 'register' && styles.modeTextActive]}>
            Crear cuenta
          </Text>
        </Pressable>
      </View>

      <Text style={styles.label}>Correo electrónico</Text>
      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="tu@correo.com"
        placeholderTextColor={theme.colors.textMuted}
        autoCapitalize="none"
        keyboardType="email-address"
        style={styles.input}
      />

      <Text style={styles.label}>Contraseña</Text>
      <TextInput
        value={password}
        onChangeText={setPassword}
        placeholder="Mínimo 6 caracteres"
        placeholderTextColor={theme.colors.textMuted}
        secureTextEntry
        style={styles.input}
      />

      {feedback && (
        <Text style={[styles.feedback, feedback.isError && styles.feedbackError]}>
          {feedback.text}
        </Text>
      )}

      <ActionButton
        label={
          loading
            ? 'Procesando...'
            : mode === 'login'
              ? 'Iniciar sesión'
              : 'Crear cuenta'
        }
        onPress={() => {
          void handleSubmit();
        }}
        disabled={loading}
        fullWidth
        style={styles.submitBtn}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.xs
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.section,
    fontWeight: '700'
  },
  emailText: {
    color: theme.colors.navySelected,
    fontSize: theme.typography.body + 1,
    fontWeight: '700',
    marginTop: theme.spacing.sm
  },
  subtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption + 1,
    lineHeight: 18,
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.md
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.sm
  },
  modeTab: {
    flex: 1,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.sm - 2,
    alignItems: 'center'
  },
  modeTabActive: {
    backgroundColor: theme.colors.navy
  },
  modeText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  modeTextActive: {
    color: theme.colors.surface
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
  feedback: {
    color: theme.colors.accentGreen,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700',
    marginTop: theme.spacing.sm
  },
  feedbackError: {
    color: theme.colors.priorityHigh
  },
  submitBtn: {
    marginTop: theme.spacing.md
  }
});
