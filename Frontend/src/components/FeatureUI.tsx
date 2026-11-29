import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { theme } from '../theme';

export function FeatureHeader({ label, title, description, onBack }: { label: string; title: string; description: string; onBack: () => void }) {
  return <View style={styles.header}>
    <Pressable accessibilityRole="button" onPress={onBack}><Text style={styles.back}>← Inicio</Text></Pressable>
    <Text style={styles.eyebrow}>{label.toUpperCase()}</Text>
    <Text style={styles.title}>{title}</Text>
    <Text style={styles.description}>{description}</Text>
  </View>;
}

export function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return <View style={styles.panel}>{title && <Text style={styles.panelTitle}>{title}</Text>}{children}</View>;
}

export function Field({ label, value, onChangeText, placeholder, multiline, keyboardType, maxLength }: {
  label: string; value: string; onChangeText: (value: string) => void; placeholder?: string;
  multiline?: boolean; keyboardType?: 'default' | 'phone-pad'; maxLength?: number;
}) {
  return <View style={styles.field}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <TextInput
      accessibilityLabel={label}
      style={[styles.input, multiline && styles.multiline]}
      value={value}
      maxLength={maxLength}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={theme.colors.textMuted}
      multiline={multiline}
      keyboardType={keyboardType ?? 'default'}
      textAlignVertical={multiline ? 'top' : 'center'}
    />
  </View>;
}

export function Action({ label, onPress, variant = 'primary', disabled = false }: {
  label: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'danger'; disabled?: boolean;
}) {
  return <Pressable
    accessibilityRole="button"
    accessibilityState={{ disabled }}
    disabled={disabled}
    onPress={onPress}
    style={[styles.action, variant === 'secondary' && styles.secondary, variant === 'danger' && styles.danger, disabled && styles.disabled]}
  >
    <Text style={[styles.actionText, variant === 'secondary' && styles.secondaryText, variant === 'danger' && styles.dangerText]}>{label}</Text>
  </Pressable>;
}

export function Note({ children, tone = 'soft' }: { children: ReactNode; tone?: 'soft' | 'alert' }) {
  return <View style={[styles.note, tone === 'alert' && styles.alert]}><Text style={styles.noteText}>{children}</Text></View>;
}

export const featureStyles = StyleSheet.create({
  sectionTitle: { color: theme.colors.text, fontSize: theme.typography.section, fontWeight: '700', marginBottom: theme.spacing.md },
  body: { color: theme.colors.text, fontSize: theme.typography.body, lineHeight: 22 },
  muted: { color: theme.colors.textMuted, fontSize: theme.typography.body, lineHeight: 21 },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  divider: { borderBottomWidth: 1, borderBottomColor: theme.colors.border, marginVertical: theme.spacing.md },
  gap: { height: theme.spacing.md }
});

const styles = StyleSheet.create({
  header: { marginBottom: theme.spacing.lg },
  back: { color: theme.colors.navy, fontWeight: '700', marginBottom: theme.spacing.xl },
  eyebrow: { color: theme.colors.navySelected, fontSize: theme.typography.caption, fontWeight: '700', letterSpacing: 1 },
  title: { color: theme.colors.text, fontSize: theme.typography.title, fontWeight: '700', marginTop: theme.spacing.sm },
  description: { color: theme.colors.textMuted, fontSize: theme.typography.body, lineHeight: 22, marginTop: theme.spacing.sm },
  panel: { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: theme.radius.md, padding: theme.spacing.md, marginBottom: theme.spacing.md },
  panelTitle: { color: theme.colors.text, fontSize: theme.typography.section, fontWeight: '700', marginBottom: theme.spacing.md },
  field: { marginBottom: theme.spacing.md },
  fieldLabel: { color: theme.colors.text, fontSize: theme.typography.body, fontWeight: '600', marginBottom: theme.spacing.sm },
  input: { backgroundColor: theme.colors.background, borderColor: theme.colors.border, borderWidth: 1, borderRadius: theme.radius.sm, minHeight: 48, paddingHorizontal: theme.spacing.md, color: theme.colors.text, fontSize: theme.typography.body },
  multiline: { minHeight: 92, paddingTop: theme.spacing.md },
  action: { backgroundColor: theme.colors.navy, borderRadius: theme.radius.sm, minHeight: 46, paddingHorizontal: theme.spacing.md, alignItems: 'center', justifyContent: 'center', marginBottom: theme.spacing.sm },
  secondary: { backgroundColor: theme.colors.lavender },
  danger: { backgroundColor: '#FCE7E7' },
  disabled: { opacity: 0.45 },
  actionText: { color: theme.colors.surface, fontWeight: '700', fontSize: theme.typography.body },
  secondaryText: { color: theme.colors.navy },
  dangerText: { color: '#8A2626' },
  note: { backgroundColor: theme.colors.lavender, padding: theme.spacing.md, borderRadius: theme.radius.md, marginBottom: theme.spacing.md },
  alert: { backgroundColor: theme.colors.food },
  noteText: { color: theme.colors.text, fontSize: theme.typography.body, lineHeight: 21 }
});
