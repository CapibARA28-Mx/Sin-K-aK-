import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ModuleDefinition } from '../types/module';
import { theme } from '../theme';

type Props = { module: ModuleDefinition; onPress: () => void };

export function ModuleCard({ module, onPress }: Props) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={styles.card}>
    <View style={[styles.icon, { backgroundColor: module.tint }]}><Text style={styles.iconText}>{module.icon}</Text></View>
    <Text style={styles.title}>{module.title}</Text>
    <Text style={styles.description}>{module.description}</Text>
    <Text style={styles.link}>Explorar →</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: theme.colors.surface, borderRadius: theme.radius.md, padding: theme.spacing.md, borderWidth: 1, borderColor: theme.colors.border, marginBottom: theme.spacing.md },
  icon: { width: 36, height: 36, borderRadius: theme.radius.sm, alignItems: 'center', justifyContent: 'center', marginBottom: theme.spacing.md },
  iconText: { fontSize: 20, color: theme.colors.navy },
  title: { color: theme.colors.text, fontSize: theme.typography.section, fontWeight: '700', marginBottom: theme.spacing.xs },
  description: { color: theme.colors.textMuted, fontSize: theme.typography.body, lineHeight: 21, marginBottom: theme.spacing.md },
  link: { color: theme.colors.navySelected, fontWeight: '700' }
});
