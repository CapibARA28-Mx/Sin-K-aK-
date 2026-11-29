import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';

type Props = { title: string; description: string; items: string[]; onBack: () => void };

export function ModulePage({ title, description, items, onBack }: Props) {
  return <View>
    <Pressable accessibilityRole="button" onPress={onBack}><Text style={styles.back}>← Inicio</Text></Pressable>
    <Text style={styles.eyebrow}>MÓDULO</Text>
    <Text style={styles.title}>{title}</Text>
    <Text style={styles.description}>{description}</Text>
    {items.map(item => <View key={item} style={styles.card}><Text style={styles.item}>{item}</Text><Text style={styles.chevron}>›</Text></View>)}
  </View>;
}

const styles = StyleSheet.create({
  back: { color: theme.colors.navy, fontWeight: '700', marginBottom: theme.spacing.xl },
  eyebrow: { color: theme.colors.textMuted, fontSize: theme.typography.caption, fontWeight: '700', letterSpacing: 1 },
  title: { color: theme.colors.text, fontSize: theme.typography.title, fontWeight: '700', marginTop: theme.spacing.sm },
  description: { color: theme.colors.textMuted, fontSize: theme.typography.body, lineHeight: 22, marginTop: theme.spacing.sm, marginBottom: theme.spacing.lg },
  card: { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.md, padding: theme.spacing.md, marginBottom: theme.spacing.sm, flexDirection: 'row', justifyContent: 'space-between' },
  item: { color: theme.colors.text, fontSize: theme.typography.body, fontWeight: '600' },
  chevron: { color: theme.colors.textMuted, fontSize: 20 }
});
