import { Text, View, StyleSheet } from 'react-native';
import { ModuleCard } from '../../components/ModuleCard';
import { modules } from '../../mocks/modules';
import { theme } from '../../theme';
import type { ModuleId } from '../../types/module';

export function DashboardScreen({ onNavigate }: { onNavigate: (id: ModuleId) => void }) {
  return <View>
    <Text style={styles.eyebrow}>CENTRO DE PREPARACIÓN</Text>
    <Text style={styles.title}>Hola, ¿cómo podemos ayudarte?</Text>
    <Text style={styles.description}>Encuentra orientación y organiza lo esencial para tu hogar durante un apagón.</Text>
    <Text style={styles.section}>¿Qué necesitas hoy?</Text>
    {modules.map(module => <ModuleCard key={module.id} module={module} onPress={() => onNavigate(module.id)} />)}
  </View>;
}

const styles = StyleSheet.create({
  eyebrow: { color: theme.colors.navySelected, fontSize: theme.typography.caption, fontWeight: '700', letterSpacing: 1 },
  title: { color: theme.colors.text, fontSize: theme.typography.title, fontWeight: '700', marginTop: theme.spacing.sm },
  description: { color: theme.colors.textMuted, fontSize: theme.typography.body, lineHeight: 22, marginTop: theme.spacing.sm, marginBottom: theme.spacing.xl },
  section: { color: theme.colors.text, fontSize: theme.typography.section, fontWeight: '700', marginBottom: theme.spacing.md }
});
