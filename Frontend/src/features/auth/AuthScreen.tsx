import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { supabase } from '../../services/supabase';
import { theme } from '../../theme';

export function AuthScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(register: boolean) {
    if (!email.trim() || !password) { setMessage('Escribe tu correo y contraseña.'); return; }
    setBusy(true);
    setMessage('');
    try {
      const result = register
        ? await supabase.auth.signUp({ email: email.trim(), password })
        : await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (result.error) {
        setMessage(result.error.message);
      } else if (register && !result.data.session) {
        setMessage('Revisa tu correo para confirmar la cuenta y luego inicia sesión.');
      }
    } catch {
      setMessage('No se pudo conectar. Comprueba tu conexión e inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  return <View style={styles.root}>
    <Text style={styles.brand}>Sin K'ak'</Text>
    <Text style={styles.title}>Tu plan ante apagones</Text>
    <Text style={styles.intro}>Entra a tu cuenta para conservar tus contactos, fichas de salud y plan de seguridad.</Text>
    <TextInput accessibilityLabel="Correo electrónico" autoCapitalize="none" autoComplete="email" keyboardType="email-address"
      value={email} onChangeText={setEmail} placeholder="Correo electrónico" style={styles.input} />
    <TextInput accessibilityLabel="Contraseña" autoCapitalize="none" autoComplete="password" secureTextEntry
      value={password} onChangeText={setPassword} placeholder="Contraseña" style={styles.input} />
    {message ? <Text style={styles.message}>{message}</Text> : null}
    {busy ? <ActivityIndicator color={theme.colors.navySelected} /> : <>
      <Pressable accessibilityRole="button" onPress={() => { void submit(false); }} style={styles.primary}><Text style={styles.primaryText}>Iniciar sesión</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={() => { void submit(true); }} style={styles.secondary}><Text style={styles.secondaryText}>Crear cuenta</Text></Pressable>
    </>}
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.background, justifyContent: 'center', padding: theme.spacing.lg },
  brand: { color: theme.colors.navySelected, fontSize: 20, fontWeight: '800', marginBottom: theme.spacing.sm },
  title: { color: theme.colors.navy, fontSize: 28, fontWeight: '800', marginBottom: theme.spacing.sm },
  intro: { color: theme.colors.textMuted, fontSize: theme.typography.body, lineHeight: 23, marginBottom: theme.spacing.lg },
  input: { backgroundColor: theme.colors.surface, color: theme.colors.text, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.sm, minHeight: 50, paddingHorizontal: theme.spacing.md, marginBottom: theme.spacing.md },
  message: { color: theme.colors.text, marginBottom: theme.spacing.md },
  primary: { backgroundColor: theme.colors.navySelected, borderRadius: theme.radius.sm, minHeight: 50, alignItems: 'center', justifyContent: 'center', marginBottom: theme.spacing.sm },
  primaryText: { color: theme.colors.surface, fontWeight: '700' },
  secondary: { borderColor: theme.colors.navySelected, borderWidth: 1, borderRadius: theme.radius.sm, minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: theme.colors.navySelected, fontWeight: '700' }
});
