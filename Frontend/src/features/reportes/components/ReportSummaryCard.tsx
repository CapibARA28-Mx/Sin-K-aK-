import { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '../../../components/ActionButton';
import { StatusBadge } from '../../../components/StatusBadge';
import {
  buildCfeReportSummary,
  cfeDisclaimer,
  cfeOfficialChannels,
  isReportReady,
  type OutageReportForm
} from '../../../mocks/reportes';
import { theme } from '../../../theme';

type Props = {
  form: OutageReportForm;
  onEdit: () => void;
};

export function ReportSummaryCard({ form, onEdit }: Props) {
  const [feedback, setFeedback] = useState<string>('');
  const ready = isReportReady(form);
  const summaryText = buildCfeReportSummary(form);

  const handleShare = async () => {
    try {
      const result = await Share.share({
        title: 'Resumen de reporte CFE',
        message: summaryText
      });
      if (result.action === Share.sharedAction) {
        setFeedback('Resumen compartido correctamente.');
      }
    } catch {
      setFeedback('No se pudo abrir el menú para compartir en este dispositivo.');
    }
  };

  return (
    <View>
      <View style={styles.summaryCard}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Resumen listo para CFE</Text>
          <StatusBadge
            label={ready ? 'Completo' : 'Faltan datos'}
            tone={ready ? 'low' : 'medium'}
            showDot
          />
        </View>

        {!ready && (
          <Text style={styles.helperWarning}>
            Te recomendamos completar Ubicación, Fecha, Hora de inicio y Descripción de la falla para agilizar tu reporte.
          </Text>
        )}

        <View style={styles.previewBox}>
          <Text selectable style={styles.previewText}>
            {summaryText}
          </Text>
        </View>

        {feedback !== '' && <Text style={styles.feedback}>{feedback}</Text>}

        <View style={styles.actions}>
          <ActionButton
            label="Compartir o copiar resumen"
            onPress={handleShare}
            fullWidth
          />
          <ActionButton
            label="Editar datos del apagón"
            onPress={onEdit}
            variant="outline"
            fullWidth
          />
        </View>
      </View>

      <View style={styles.channelsCard}>
        <Text style={styles.channelsTitle}>Canales oficiales de CFE</Text>
        <Text style={styles.disclaimer}>{cfeDisclaimer}</Text>

        {cfeOfficialChannels.map(channel => (
          <View key={channel.id} style={styles.channelRow}>
            <Text style={styles.channelName}>{channel.title}</Text>
            <Text style={styles.channelDetail}>{channel.detail}</Text>
            <Text style={styles.channelDescription}>{channel.description}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.section,
    fontWeight: '700'
  },
  helperWarning: {
    color: theme.colors.priorityMedium,
    fontSize: theme.typography.caption + 1,
    lineHeight: 18,
    marginBottom: theme.spacing.sm
  },
  previewBox: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    padding: theme.spacing.md
  },
  previewText: {
    color: theme.colors.text,
    fontSize: theme.typography.body - 1,
    lineHeight: 21
  },
  feedback: {
    color: theme.colors.accentGreen,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700',
    marginTop: theme.spacing.sm
  },
  actions: {
    marginTop: theme.spacing.md,
    gap: theme.spacing.sm
  },
  channelsCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  channelsTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.section,
    fontWeight: '700',
    marginBottom: theme.spacing.xs
  },
  disclaimer: {
    color: theme.colors.infoText,
    backgroundColor: theme.colors.infoBg,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.sm + 2,
    fontSize: theme.typography.caption + 1,
    lineHeight: 18,
    marginBottom: theme.spacing.md
  },
  channelRow: {
    paddingVertical: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border
  },
  channelName: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '700'
  },
  channelDetail: {
    color: theme.colors.accentGreen,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700',
    marginTop: 2
  },
  channelDescription: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption + 1,
    lineHeight: 18,
    marginTop: theme.spacing.xs
  }
});
