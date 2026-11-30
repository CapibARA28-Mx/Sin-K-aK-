import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '../../components/ActionButton';
import {
  createInitialReportForm,
  type OutageReportForm
} from '../../mocks/reportes';
import { theme } from '../../theme';
import {
  formatDateDDMMYYYY,
  formatOutageClock,
  formatOutageDurationText,
  formatTimeHHMM
} from '../../utils/outageTimer';
import { ReportForm } from './components/ReportForm';
import { ReportSummaryCard } from './components/ReportSummaryCard';

type ReportesTab = 'formulario' | 'resumen';

type Props = {
  onBack: () => void;
  outageStartedAt?: Date | null;
  elapsedSeconds?: number;
};

export function ReportesScreen({
  onBack,
  outageStartedAt = null,
  elapsedSeconds = 0
}: Props) {
  const [activeTab, setActiveTab] = useState<ReportesTab>('formulario');
  const [form, setForm] = useState<OutageReportForm>(() =>
    createInitialReportForm(undefined, outageStartedAt, elapsedSeconds)
  );
  const [syncedNotice, setSyncedNotice] = useState(Boolean(outageStartedAt));

  useEffect(() => {
    if (!outageStartedAt) return;
    setForm(prev => ({
      ...prev,
      fecha: formatDateDDMMYYYY(outageStartedAt),
      horaInicio: formatTimeHHMM(outageStartedAt),
      duracionEstimada: formatOutageDurationText(elapsedSeconds)
    }));
    setSyncedNotice(true);
  }, [outageStartedAt]);

  const handleChangeField = <K extends keyof OutageReportForm>(
    field: K,
    value: OutageReportForm[K]
  ) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleReset = () => {
    setForm(createInitialReportForm(undefined, outageStartedAt, elapsedSeconds));
    setSyncedNotice(Boolean(outageStartedAt));
  };

  const handleSyncOutageTimer = () => {
    if (!outageStartedAt) return;
    setForm(prev => ({
      ...prev,
      fecha: formatDateDDMMYYYY(outageStartedAt),
      horaInicio: formatTimeHHMM(outageStartedAt),
      duracionEstimada: formatOutageDurationText(elapsedSeconds)
    }));
    setSyncedNotice(true);
  };

  return (
    <View>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
        <Text style={styles.backText}>← Volver al inicio</Text>
      </Pressable>

      <View style={styles.header}>
        <Text style={styles.eyebrow}>REPORTE DE FALLA</Text>
        <Text style={styles.title}>Reportes a CFE</Text>
        <Text style={styles.description}>
          Usa los datos de tu perfil para copiar el reporte limpio en la app o seguir la guía paso a paso al marcar 071.
        </Text>
      </View>

      {outageStartedAt && (
        <View style={styles.timerSyncCard}>
          <Text style={styles.timerSyncLabel}>APAGÓN ACTIVO DETECTADO</Text>
          <Text style={styles.timerSyncText}>
            Llevas {formatOutageClock(elapsedSeconds)} sin red (desde las{' '}
            {formatTimeHHMM(outageStartedAt)} h).
          </Text>
          <ActionButton
            label={
              syncedNotice
                ? '✓ Datos del timer aplicados'
                : 'Usar datos del timer en mi reporte'
            }
            onPress={handleSyncOutageTimer}
            variant="secondary"
            fullWidth
            style={styles.timerSyncButton}
          />
        </View>
      )}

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
    marginBottom: theme.spacing.sm
  },
  backText: {
    color: theme.colors.accentGreen,
    fontSize: theme.typography.body,
    fontWeight: '700'
  },
  header: {
    marginBottom: theme.spacing.lg
  },
  eyebrow: {
    color: theme.colors.navySelected,
    fontSize: theme.typography.caption,
    fontWeight: '700',
    letterSpacing: 1
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.title,
    fontWeight: '700',
    marginTop: theme.spacing.xs
  },
  description: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    lineHeight: 21,
    marginTop: theme.spacing.xs
  },
  timerSyncCard: {
    backgroundColor: theme.colors.food,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.warning,
    marginBottom: theme.spacing.lg
  },
  timerSyncLabel: {
    color: theme.colors.priorityMedium,
    fontSize: theme.typography.caption,
    fontWeight: '700',
    letterSpacing: 0.8
  },
  timerSyncText: {
    color: theme.colors.navy,
    fontSize: theme.typography.body,
    fontWeight: '600',
    marginTop: theme.spacing.xs
  },
  timerSyncButton: {
    marginTop: theme.spacing.md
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
