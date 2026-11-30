import { Pressable, StyleSheet, Text } from 'react-native';
import { theme } from '../theme';

export function BackToHome({ onPress }: { onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel="Volver al inicio" onPress={onPress} style={styles.button}>
    <Text style={styles.label}>← Volver al inicio</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  button: { alignSelf: 'flex-start', paddingVertical: theme.spacing.xs, marginBottom: theme.spacing.sm },
  label: { color: theme.colors.accentGreen, fontSize: theme.typography.body, fontWeight: '700' }
});
