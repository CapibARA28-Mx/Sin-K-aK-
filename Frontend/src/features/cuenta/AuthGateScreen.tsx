import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { ActionButton } from '../../components/ActionButton';
import { BrandLogo } from '../../components/BrandLogo';
import {
  requestPasswordReset,
  signInWithEmail,
  signUpWithEmail,
  type AuthUserSummary
} from '../../services/accountService';
import { theme } from '../../theme';

type AuthMode = 'login' | 'register' | 'reset';

type Props = {
  onAuthenticated: (user: AuthUserSummary) => void;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthGateScreen({ onAuthenticated }: Props) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; isError: boolean } | null>(null);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setFeedback(null);
    setConfirmPassword('');
  };

  const handleSubmit = async () => {
    const cleanEmail = email.trim();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setFeedback({ text: 'Ingresa un correo electrónico válido.', isError: true });
      return;
    }

    if (mode === 'reset') {
      setLoading(true);
      setFeedback(null);
      const resetRes = await requestPasswordReset(cleanEmail);
      setLoading(false);
      setFeedback({ text: resetRes.message, isError: !resetRes.ok });
      return;
    }

    if (password.length < 6) {
      setFeedback({
        text: 'La contraseña debe tener al menos 6 caracteres.',
        isError: true
      });
      return;
    }
    if (mode === 'register' && password !== confirmPassword) {
      setFeedback({ text: 'Las contraseñas no coinciden.', isError: true });
      return;
    }

    setLoading(true);
    setFeedback(null);

    const result =
      mode === 'login'
        ? await signInWithEmail(cleanEmail, password)
        : await signUpWithEmail(cleanEmail, password);

    setLoading(false);

    if (result.ok && result.user) {
      onAuthenticated(result.user);
      return;
    }

    setFeedback({ text: result.message, isError: !result.ok });
    if (result.ok) {
      setMode('login');
      setPassword('');
      setConfirmPassword('');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandBlock}>
          <BrandLogo size={84} />
          <Text style={styles.brandTitle}>Sin K'ak'</Text>
          <Text style={styles.brandSubtitle}>
            Tu guía y respaldo familiar durante apagones
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.modeSwitch}>
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === 'login' }}
              onPress={() => switchMode('login')}
              style={[styles.modeTab, mode === 'login' && styles.modeTabActive]}
            >
              <Text style={[styles.modeText, mode === 'login' && styles.modeTextActive]}>
                Iniciar sesión
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === 'register' }}
              onPress={() => switchMode('register')}
              style={[styles.modeTab, mode === 'register' && styles.modeTabActive]}
            >
              <Text style={[styles.modeText, mode === 'register' && styles.modeTextActive]}>
                Crear cuenta
              </Text>
            </Pressable>
          </View>

          <Text style={styles.cardHeading}>
            {mode === 'login'
              ? 'Bienvenido de nuevo'
              : mode === 'register'
                ? 'Crea tu cuenta familiar'
                : 'Restablecer contraseña'}
          </Text>
          <Text style={styles.cardSubheading}>
            {mode === 'login'
              ? 'Valida tu cuenta para acceder a tu hogar, alimentos y reportes a CFE.'
              : mode === 'register'
                ? 'Regístrate para guardar tus datos y fotos de forma privada en la nube.'
                : 'Ingresa tu correo y te enviaremos un enlace para crear una nueva contraseña.'}
          </Text>

          <Text style={styles.label}>Correo electrónico</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="tu@correo.com"
            placeholderTextColor={theme.colors.textMuted}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            style={styles.input}
          />

          {mode !== 'reset' && (
            <>
              <Text style={styles.label}>Contraseña</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Mínimo 6 caracteres"
                  placeholderTextColor={theme.colors.textMuted}
                  secureTextEntry={!showPassword}
                  style={styles.passwordInput}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  onPress={() => setShowPassword(prev => !prev)}
                  style={styles.eyeButton}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={theme.colors.textMuted}
                  />
                </Pressable>
              </View>
            </>
          )}

          {mode === 'register' && (
            <>
              <Text style={styles.label}>Confirmar contraseña</Text>
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Repite tu contraseña"
                placeholderTextColor={theme.colors.textMuted}
                secureTextEntry={!showPassword}
                style={styles.input}
              />
            </>
          )}

          {mode === 'login' && (
            <Pressable
              accessibilityRole="button"
              onPress={() => switchMode('reset')}
              style={styles.forgotLink}
            >
              <Text style={styles.forgotLinkText}>¿Olvidaste tu contraseña?</Text>
            </Pressable>
          )}

          {mode === 'reset' && (
            <Pressable
              accessibilityRole="button"
              onPress={() => switchMode('login')}
              style={styles.forgotLink}
            >
              <Text style={styles.forgotLinkText}>← Volver a Iniciar sesión</Text>
            </Pressable>
          )}

          {feedback && (
            <View
              style={[
                styles.feedbackBox,
                feedback.isError ? styles.feedbackErrorBox : styles.feedbackOkBox
              ]}
            >
              <Text
                style={[
                  styles.feedbackText,
                  feedback.isError ? styles.feedbackErrorText : styles.feedbackOkText
                ]}
              >
                {feedback.text}
              </Text>
            </View>
          )}

          <ActionButton
            label={
              loading
                ? 'Validando...'
                : mode === 'login'
                  ? 'Entrar a Sin K’ak’ →'
                  : mode === 'register'
                    ? 'Crear cuenta →'
                    : 'Enviar enlace de recuperación →'
            }
            onPress={() => {
              void handleSubmit();
            }}
            disabled={loading}
            fullWidth
            style={styles.submitBtn}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.navy
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: theme.spacing.lg
  },
  brandTitle: {
    color: theme.colors.surface,
    fontSize: 30,
    fontWeight: '700',
    marginTop: theme.spacing.sm
  },
  brandSubtitle: {
    color: theme.colors.lavenderStrong,
    fontSize: theme.typography.body,
    textAlign: 'center',
    marginTop: theme.spacing.xs
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md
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
  cardHeading: {
    color: theme.colors.text,
    fontSize: theme.typography.section + 2,
    fontWeight: '700'
  },
  cardSubheading: {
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
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    borderRadius: theme.radius.sm
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 2,
    color: theme.colors.text,
    fontSize: theme.typography.body
  },
  eyeButton: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: theme.spacing.sm,
    paddingVertical: theme.spacing.xs
  },
  forgotLinkText: {
    color: theme.colors.navySelected,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  feedbackBox: {
    borderRadius: theme.radius.sm,
    padding: theme.spacing.sm + 2,
    marginTop: theme.spacing.md
  },
  feedbackErrorBox: {
    backgroundColor: theme.colors.priorityHighBg
  },
  feedbackOkBox: {
    backgroundColor: theme.colors.priorityLowBg
  },
  feedbackText: {
    fontSize: theme.typography.caption + 1,
    fontWeight: '700',
    lineHeight: 18
  },
  feedbackErrorText: {
    color: theme.colors.priorityHigh
  },
  feedbackOkText: {
    color: theme.colors.priorityLow
  },
  submitBtn: {
    marginTop: theme.spacing.lg
  }
});
