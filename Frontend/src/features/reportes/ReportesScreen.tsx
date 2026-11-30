import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ModuleHero } from '../../components/ModuleHero';
import {
  createInitialReportForm,
  type OutageReportForm
} from '../../mocks/reportes';
import { theme } from '../../theme';
import { ReportForm } from './components/ReportForm';
import { ReportSummaryCard } from './components/ReportSummaryCard';

type ReportesTab = 'formulario' | 'resumen';

const moduleSteps = [
  'Registra ubicación, hora y falla',
  'Genera tu resumen estructurado',
  'Reporta en canales oficiales de CFE'
];

export function ReportesScreen({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<ReportesTab>('formulario');
  const [form, setForm] = useState<OutageReportForm>(createInitialReportForm);

  const handleChangeField = <K extends keyof OutageReportForm>(
    field: K,
    value: OutageReportForm[K]
  ) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleReset = () => {
    setForm(createInitialReportForm());
  };

  return (
    <View>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
        <Text style={styles.backText}>← Volver al inicio</Text>
      </Pressable>

      <ModuleHero
        eyebrow="Reporte de falla"
        title="Reportes a CFE"
        description="Reúne los datos clave del apagón y genera un resumen claro para reportarlo por los canales oficiales de CFE."
        actionLabel={activeTab === 'formulario' ? 'Ver resumen →' : 'Editar datos →'}
        onActionPress={() =>
          setActiveTab(prev => (prev === 'formulario' ? 'resumen' : 'formulario'))
        }
        highlightsTitle="En este módulo"
        highlights={moduleSteps}
      />

      <View style={styles.tabs}>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'formulario' }}
          onPress={() => setActiveTab('formulario')}
          style={[styles.tab, activeTab === 'formulario' && styles.tabActive]}
        >
          <Text style={[styles.tabText, activeTab === 'formulario' && styles.tabTextActive]}>
            Datos del apagón
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'resumen' }}
          onPress={() => setActiveTab('resumen')}
          style={[styles.tab, activeTab === 'resumen' && styles.tabActive]}
        >
          <Text style={[styles.tabText, activeTab === 'resumen' && styles.tabTextActive]}>
            Resumen CFE
          </Text>
        </Pressable>
      </View>

      {activeTab === 'formulario' ? (
        <ReportForm
          form={form}
          onChangeField={handleChangeField}
          onGenerateSummary={() => setActiveTab('resumen')}
          onReset={handleReset}
        />
      ) : (
        <ReportSummaryCard form={form} onEdit={() => setActiveTab('formulario')} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: theme.spacing.xs,
    marginBottom: theme.spacing.md
  },
  backText: {
    color: theme.colors.accentGreen,
    fontSize: theme.typography.body,
    fontWeight: '700'
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg
  },
  tab: {
    flex: 1,
    paddingVertical: theme.spacing.sm + 2,
    borderRadius: theme.radius.sm,
    alignItems: 'center'
  },
  tabActive: {
    backgroundColor: theme.colors.navy
  },
  tabText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    fontWeight: '700'
  },
  tabTextActive: {
    color: theme.colors.surface
  }
});
