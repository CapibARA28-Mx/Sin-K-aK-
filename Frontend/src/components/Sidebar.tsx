import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { modules } from '../mocks/modules';
import { theme } from '../theme';
import type { ModuleId } from '../types/module';

type Props = {
  current: ModuleId;
  onClose: () => void;
  onNavigate: (screen: ModuleId) => void;
};

export function Sidebar({ current, onClose, onNavigate }: Props) {
  const { width } = useWindowDimensions();
  const entries = [{ id: 'dashboard' as const, title: 'Inicio', icon: '⌂' }, ...modules];

  return <View style={styles.overlay}>
    <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar menú" />
    <View style={[styles.drawer, { width: Math.min(300, width * 0.84) }]}>
      <View style={styles.heading}>
        <View><Text style={styles.brand}>✦  Sin K'ak'</Text><Text style={styles.subtitle}>Preparación ante apagones</Text></View>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar menú" style={styles.close}><Text style={styles.closeText}>×</Text></Pressable>
      </View>
      <Text style={styles.label}>MÓDULOS</Text>
      <ScrollView>
        {entries.map(entry => <Pressable
          key={entry.id}
          onPress={() => onNavigate(entry.id)}
          accessibilityRole="button"
          accessibilityState={{ selected: current === entry.id }}
          style={[styles.item, current === entry.id && styles.selected]}
        >
          <Text style={styles.icon}>{entry.icon}</Text>
          <Text style={[styles.itemText, current === entry.id && styles.selectedText]}>{entry.title}</Text>
        </Pressable>)}
      </ScrollView>
      <Text style={styles.footer}>Sin K'ak' · Android</Text>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 10, flexDirection: 'row' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(5, 13, 27, 0.55)' },
  drawer: { backgroundColor: theme.colors.navy, height: '100%', paddingHorizontal: theme.spacing.md, paddingTop: theme.spacing.xl + theme.spacing.md, paddingBottom: theme.spacing.md },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: theme.spacing.xl },
  brand: { color: theme.colors.surface, fontSize: theme.typography.section, fontWeight: '700' },
  subtitle: { color: theme.colors.lavenderStrong, fontSize: theme.typography.caption, marginTop: theme.spacing.xs },
  close: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: theme.colors.surface, fontSize: 28, lineHeight: 32 },
  label: { color: theme.colors.textMuted, fontSize: theme.typography.caption, fontWeight: '700', letterSpacing: 1, marginHorizontal: theme.spacing.sm, marginBottom: theme.spacing.sm },
  item: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: theme.spacing.md, borderRadius: theme.radius.sm, marginBottom: theme.spacing.xs },
  selected: { backgroundColor: theme.colors.navySelected },
  icon: { color: theme.colors.lavenderStrong, fontSize: 19, width: 32 },
  itemText: { color: theme.colors.lavenderStrong, fontSize: theme.typography.body },
  selectedText: { color: theme.colors.surface, fontWeight: '700' },
  footer: { color: theme.colors.textMuted, fontSize: theme.typography.caption, paddingTop: theme.spacing.md, borderTopWidth: 1, borderTopColor: theme.colors.navyMuted }
});
