import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { supabase } from '../../services/supabase';
import { theme } from '../../theme';

export function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [registered, setRegistered] = useState(false);

  function changeMode(next: 'login' | 'register') {
    setMode(next);
    setPassword('');
    setMessage('');
    setRegistered(false);
  }

  async function submit() {
    if (!email.trim() || !password) { setMessage('Escribe tu correo y contraseña.'); return; }
    setBusy(true);
    setMessage('');
    try {
      const result = mode === 'register'
        ? await supabase.auth.signUp({ email: email.trim(), password })
        : await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (result.error) {
        setMessage(result.error.code === 'over_email_send_rate_limit'
          ? 'Supabase alcanzó el límite de correos del proyecto. Revisa si ya recibiste la confirmación o espera antes de volver a intentarlo.'
          : result.error.message);
      } else if (mode === 'register' && !result.data.session) {
        setRegistered(true);
        setPassword('');
      }
    } catch {
      setMessage('No se pudo conectar. Comprueba tu conexión e inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  return <View style={styles.root}>
    <Text style={styles.brand}>Sin K'ak'</Text>
    {mode === 'register' && <Pressable accessibilityRole="button" onPress={() => changeMode('login')} style={styles.back}><Text style={styles.backText}>← Volver</Text></Pressable>}
    <Text style={styles.title}>{mode === 'login' ? 'Iniciar sesión' : registered ? 'Revisa tu correo' : 'Crear cuenta'}</Text>
    <Text style={styles.intro}>{mode === 'login'
      ? 'Entra a tu cuenta para conservar tus contactos, fichas de salud y plan de seguridad.'
      : registered ? `Enviamos un enlace de confirmación a ${email.trim()}. Confirma tu correo antes de iniciar sesión.`
        : 'Escribe tu correo y elige una contraseña para guardar tu plan.'}</Text>
    {!registered && <>
      <TextInput accessibilityLabel="Correo electrónico" autoCapitalize="none" autoComplete="email" keyboardType="email-address"
        value={email} onChangeText={setEmail} placeholder="Correo electrónico" style={styles.input} />
      <TextInput accessibilityLabel="Contraseña" autoCapitalize="none" autoComplete="password" secureTextEntry
        value={password} onChangeText={setPassword} placeholder={mode === 'register' ? 'Crea una contraseña' : 'Contraseña'} style={styles.input} />
    </>}
    {message ? <Text style={styles.message}>{message}</Text> : null}
    {busy ? <ActivityIndicator color={theme.colors.navySelected} /> : registered ? (
      <Pressable accessibilityRole="button" onPress={() => changeMode('login')} style={styles.primary}><Text style={styles.primaryText}>Ir a iniciar sesión</Text></Pressable>
    ) : <>
      <Pressable accessibilityRole="button" onPress={() => { void submit(); }} style={styles.primary}>
        <Text style={styles.primaryText}>{mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}</Text>
      </Pressable>
      {mode === 'login' && <Pressable accessibilityRole="button" onPress={() => changeMode('register')} style={styles.secondary}>
        <Text style={styles.secondaryText}>Crear cuenta nueva</Text>
      </Pressable>}
    </>}
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.background, justifyContent: 'center', padding: theme.spacing.lg },
  brand: { color: theme.colors.navySelected, fontSize: 20, fontWeight: '800', marginBottom: theme.spacing.sm },
  title: { color: theme.colors.navy, fontSize: 28, fontWeight: '800', marginBottom: theme.spacing.sm },
  intro: { color: theme.colors.textMuted, fontSize: theme.typography.body, lineHeight: 23, marginBottom: theme.spacing.lg },
  back: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', marginBottom: theme.spacing.sm },
  backText: { color: theme.colors.navySelected, fontSize: theme.typography.body, fontWeight: '700' },
  input: { backgroundColor: theme.colors.surface, color: theme.colors.text, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.sm, minHeight: 50, paddingHorizontal: theme.spacing.md, marginBottom: theme.spacing.md },
  message: { color: theme.colors.text, marginBottom: theme.spacing.md },
  primary: { backgroundColor: theme.colors.navySelected, borderRadius: theme.radius.sm, minHeight: 50, alignItems: 'center', justifyContent: 'center', marginBottom: theme.spacing.sm },
  primaryText: { color: theme.colors.surface, fontWeight: '700' },
  secondary: { borderColor: theme.colors.navySelected, borderWidth: 1, borderRadius: theme.radius.sm, minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: theme.colors.navySelected, fontWeight: '700' }
});
