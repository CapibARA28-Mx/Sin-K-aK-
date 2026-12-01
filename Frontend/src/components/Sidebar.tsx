import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { modules } from '../mocks/modules';
import { theme } from '../theme';
import type { ModuleId } from '../types/module';
import { BrandLogo } from './BrandLogo';
import { ModuleIcon } from './ModuleIcon';

type Props = {
  current: ModuleId;
  email: string;
  onClose: () => void;
  onNavigate: (screen: ModuleId) => void;
  onSignOut: () => void;
};

export function Sidebar({ current, email, onClose, onNavigate, onSignOut }: Props) {
  const { width } = useWindowDimensions();
  const entries: Array<{ id: ModuleId; title: string }> = [
    { id: 'dashboard', title: 'Inicio' },
    ...modules.map(m => ({ id: m.id, title: m.title }))
  ];

  return <View style={styles.overlay}>
    <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar menú" />
    <View style={[styles.drawer, { width: Math.min(300, width * 0.84) }]}>
      <View style={styles.heading}>
        <View style={styles.brandRow}>
          <BrandLogo size={50} />
          <View style={styles.brandText}>
            <Text style={styles.brand}>Sin K'ak'</Text>
            <Text style={styles.subtitle} numberOfLines={1}>Preparación ante apagones</Text>
          </View>
        </View>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar menú" style={styles.close}><Text style={styles.closeText}>×</Text></Pressable>
      </View>
      <Text style={styles.label}>MÓDULOS</Text>
      <ScrollView style={styles.list}>
        {entries.map(entry => {
          const isSelected = current === entry.id;
          return <Pressable
            key={entry.id}
            onPress={() => onNavigate(entry.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            style={[styles.item, isSelected && styles.selected]}
          >
            <View style={styles.icon}>
              <ModuleIcon
                moduleId={entry.id}
                size={20}
                color={isSelected ? theme.colors.surface : theme.colors.lavenderStrong}
              />
            </View>
            <Text style={[styles.itemText, isSelected && styles.selectedText]}>{entry.title}</Text>
          </Pressable>;
        })}
      </ScrollView>
      <View style={styles.footer}>
        <Text style={styles.account} numberOfLines={1}>{email}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar sesión" onPress={onSignOut} style={styles.signOut}>
          <Text style={styles.signOutText}>Cerrar sesión</Text>
        </Pressable>
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 10, flexDirection: 'row' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(5, 13, 27, 0.55)' },
  drawer: { backgroundColor: theme.colors.navy, height: '100%', paddingHorizontal: theme.spacing.md, paddingTop: theme.spacing.xl + theme.spacing.md, paddingBottom: theme.spacing.md },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: theme.spacing.xl },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, flexShrink: 1 },
  brandText: { flexShrink: 1 },
  brand: { color: theme.colors.surface, fontSize: theme.typography.section, fontWeight: '700' },
  subtitle: { color: theme.colors.lavenderStrong, fontSize: theme.typography.caption, marginTop: theme.spacing.xs },
  close: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: theme.colors.surface, fontSize: 28, lineHeight: 32 },
  label: { color: theme.colors.textMuted, fontSize: theme.typography.caption, fontWeight: '700', letterSpacing: 1, marginHorizontal: theme.spacing.sm, marginBottom: theme.spacing.sm },
  list: { flex: 1 },
  item: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: theme.spacing.md, borderRadius: theme.radius.sm, marginBottom: theme.spacing.xs },
  selected: { backgroundColor: theme.colors.navySelected },
  icon: { width: 32, alignItems: 'center', justifyContent: 'center' },
  itemText: { color: theme.colors.lavenderStrong, fontSize: theme.typography.body },
  selectedText: { color: theme.colors.surface, fontWeight: '700' },
  footer: { paddingTop: theme.spacing.md, borderTopWidth: 1, borderTopColor: theme.colors.navyMuted },
  account: { color: theme.colors.lavenderStrong, fontSize: theme.typography.caption, marginHorizontal: theme.spacing.md, marginBottom: theme.spacing.sm },
  signOut: { minHeight: 48, justifyContent: 'center', paddingHorizontal: theme.spacing.md, borderRadius: theme.radius.sm },
  signOutText: { color: theme.colors.surface, fontSize: theme.typography.body, fontWeight: '700' }
});
