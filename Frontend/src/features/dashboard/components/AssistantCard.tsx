import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '../../../components/ActionButton';
import { theme } from '../../../theme';
import type { ModuleId } from '../../../types/module';

type Props = {
  onNavigate: (id: ModuleId) => void;
};

export function AssistantCard({ onNavigate }: Props) {
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded(prev => !prev)}
        style={styles.headerRow}
      >
        <View style={styles.iconCircle}>
          <Text style={styles.iconText}>✦</Text>
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title}>Pregúntale a Lumi</Text>
          <Text style={styles.subtitle}>
            Asistente de orientación durante apagones
          </Text>
        </View>
        <Text style={styles.chevron}>{expanded ? '▲' : '▼'}</Text>
      </Pressable>

      {expanded && (
        <View style={styles.body}>
          <Text style={styles.bodyText}>
            En la etapa de IA, Lumi responderá tus dudas con fuentes confiables sobre alimentos,
            salud y te guiará al llenar tu reporte a CFE. Mientras tanto, puedes usar las guías
            rápidas:
          </Text>
          <View style={styles.actionsRow}>
            <ActionButton
              label="Guía de alimentos"
              onPress={() => onNavigate('alimentos')}
              variant="primary"
              style={styles.actionItem}
            />
            <ActionButton
              label="Reporte CFE"
              onPress={() => onNavigate('reportes')}
              variant="outline"
              style={styles.actionItem}
            />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.navy,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    marginTop: theme.spacing.sm
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.navySelected,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md
  },
  iconText: {
    color: theme.colors.lavender,
    fontSize: 18
  },
  headerText: {
    flex: 1
  },
  title: {
    color: theme.colors.surface,
    fontSize: theme.typography.body,
    fontWeight: '700'
  },
  subtitle: {
    color: theme.colors.lavenderStrong,
    fontSize: theme.typography.caption,
    marginTop: 2
  },
  chevron: {
    color: theme.colors.lavenderStrong,
    fontSize: 12,
    marginLeft: theme.spacing.sm
  },
  body: {
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.navyBorder
  },
  bodyText: {
    color: theme.colors.lavender,
    fontSize: theme.typography.body,
    lineHeight: 21,
    marginBottom: theme.spacing.md
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm
  },
  actionItem: {
    paddingHorizontal: theme.spacing.md
  }
});
