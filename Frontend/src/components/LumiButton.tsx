import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';

export function LumiButton({ onPress, showLabel }: { onPress: () => void; showLabel: boolean }) {
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel="Pregúntale a Lumi"
    accessibilityHint="Abre el asistente de orientación ante apagones"
    onPress={onPress}
    style={[styles.button, showLabel ? styles.expanded : styles.compact]}
  >
    <View style={[styles.iconCircle, showLabel && styles.iconWithLabel]}><Text style={styles.icon}>✦</Text></View>
    {showLabel && <Text style={styles.label}>Pregúntale a Lumi</Text>}
  </Pressable>;
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute', right: theme.spacing.md, bottom: theme.spacing.lg, zIndex: 5,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 56,
    borderRadius: 28,
    elevation: 8, shadowColor: theme.colors.navy, shadowOpacity: 0.22,
    shadowRadius: 10, shadowOffset: { width: 0, height: 4 }
  },
  compact: { width: 56, backgroundColor: '#7467E8' },
  expanded: { backgroundColor: theme.colors.navy, paddingLeft: 6, paddingRight: theme.spacing.md },
  iconCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#7467E8', alignItems: 'center', justifyContent: 'center' },
  iconWithLabel: { marginRight: theme.spacing.sm },
  icon: { color: theme.colors.surface, fontSize: 24, fontWeight: '700' },
  label: { color: theme.colors.surface, fontSize: theme.typography.body, fontWeight: '700' }
});
