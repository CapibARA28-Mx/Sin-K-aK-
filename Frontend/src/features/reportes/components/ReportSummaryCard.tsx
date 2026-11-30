import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '../../../components/ActionButton';
import { StatusBadge } from '../../../components/StatusBadge';
import {
  buildCallScriptSteps,
  buildCleanAppReportText,
  CFE_OFFICIAL_EMAIL,
  CFE_OFFICIAL_PHONE,
  CFE_PLAY_STORE_URL,
  cfeDisclaimer,
  cfePreCheckItems,
  isReportReady,
  type OutageReportForm
} from '../../../mocks/reportes';
import { theme } from '../../../theme';

type ReportDeliveryMode = 'app' | 'llamada';

type Props = {
  form: OutageReportForm;
  onEdit: () => void;
};

export function ReportSummaryCard({ form, onEdit }: Props) {
  const [deliveryMode, setDeliveryMode] = useState<ReportDeliveryMode>('app');
  const [feedback, setFeedback] = useState<string>('');
  const ready = isReportReady(form);
  const cleanText = buildCleanAppReportText(form);
  const callSteps = buildCallScriptSteps(form);

  const handleCopy = async (value: string, label: string) => {
    try {
      await Clipboard.setStringAsync(value);
      setFeedback(`✓ ${label} copiado al portapapeles.`);
    } catch {
      setFeedback('No se pudo copiar automáticamente.');
    }
  };

  const handleOpenUrl = async (url: string, errorMessage: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      setFeedback(errorMessage);
    }
  };

  const handleCallCfe = () => {
    handleOpenUrl(
      `tel:${CFE_OFFICIAL_PHONE}`,
      `No se pudo abrir el marcador. Marca manualmente al ${CFE_OFFICIAL_PHONE}.`
    );
  };

  const handleOpenCfeApp = () => {
    handleOpenUrl(
      CFE_PLAY_STORE_URL,
      'No se pudo abrir Google Play Store en este dispositivo.'
    );
  };

  const handleOpenEmail = () => {
    const subject = encodeURIComponent('Reporte de falla en el suministro eléctrico');
    const body = encodeURIComponent(cleanText);
    handleOpenUrl(
      `mailto:${CFE_OFFICIAL_EMAIL}?subject=${subject}&body=${body}`,
      `No se encontró una app de correo. Copia la dirección: ${CFE_OFFICIAL_EMAIL}`
    );
  };

  return (
    <View>
      <View style={styles.summaryCard}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Formato de reporte</Text>
          <StatusBadge
            label={ready ? 'Completo' : 'Faltan datos'}
            tone={ready ? 'low' : 'medium'}
            showDot
          />
        </View>

        <View style={styles.modeSwitch}>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: deliveryMode === 'app' }}
            onPress={() => setDeliveryMode('app')}
            style={[styles.modeTab, deliveryMode === 'app' && styles.modeTabActive]}
          >
            <Text style={[styles.modeText, deliveryMode === 'app' && styles.modeTextActive]}>
              App (Copiar/Pegar)
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: deliveryMode === 'llamada' }}
            onPress={() => setDeliveryMode('llamada')}
            style={[styles.modeTab, deliveryMode === 'llamada' && styles.modeTabActive]}
          >
            <Text style={[styles.modeText, deliveryMode === 'llamada' && styles.modeTextActive]}>
              Llamada (071)
            </Text>
          </Pressable>
        </View>

        {!ready && (
          <Text style={styles.helperWarning}>
            Te recomendamos completar Número de servicio (RPU), Dirección, Fecha, Hora y Descripción de la falla.
          </Text>
        )}

        {feedback !== '' && <Text style={styles.feedback}>{feedback}</Text>}

        {deliveryMode === 'app' ? (
          <View>
            <Text style={styles.modeHint}>
              Texto limpio sin encabezados ni indicaciones extra: cópialo y pégalo directo en la app CFE Contigo.
            </Text>
            <View style={styles.previewBox}>
              <Text selectable style={styles.previewText}>
                {cleanText || 'Completa los datos del formulario para generar el texto limpio.'}
              </Text>
            </View>

            <View style={styles.actions}>
              <ActionButton
                label="Copiar texto limpio"
                onPress={() => handleCopy(cleanText, 'Texto del reporte')}
                disabled={!cleanText}
                fullWidth
              />
              <ActionButton
                label="Abrir / descargar CFE Contigo →"
                onPress={handleOpenCfeApp}
                variant="secondary"
                fullWidth
              />
              <ActionButton
                label="Editar datos del reporte"
                onPress={onEdit}
                variant="outline"
                fullWidth
              />
            </View>
          </View>
        ) : (
          <View>
            <View style={styles.callQuickRow}>
              <ActionButton
                label={`Llamar al ${CFE_OFFICIAL_PHONE}`}
                onPress={handleCallCfe}
                style={styles.callQuickBtn}
              />
              <ActionButton
                label={`Copiar ${CFE_OFFICIAL_PHONE}`}
                onPress={() => handleCopy(CFE_OFFICIAL_PHONE, `Número ${CFE_OFFICIAL_PHONE}`)}
                variant="outline"
                style={styles.callQuickBtn}
              />
            </View>

            <View style={styles.preCheckBox}>
              <Text style={styles.preCheckTitle}>Antes de marcar al 071</Text>
              {cfePreCheckItems.map(item => (
                <Text key={item} style={styles.preCheckItem}>
                  • {item}
                </Text>
              ))}
            </View>

            {callSteps.map(step => (
              <View key={step.step} style={styles.stepCard}>
                <View style={styles.stepHeader}>
                  <View style={styles.stepBadge}>
                    <Text style={styles.stepNumber}>{step.step}</Text>
                  </View>
                  <Text style={styles.stepPrompt}>{step.prompt}</Text>
                </View>

                <View style={styles.sayBox}>
                  <Text style={styles.sayLabel}>{step.sayLabel}</Text>
                  <Text selectable style={styles.sayValue}>
                    {step.value}
                  </Text>
                </View>

                {step.tip && <Text style={styles.stepTip}>{step.tip}</Text>}
              </View>
            ))}

            <ActionButton
              label="Editar datos del reporte"
              onPress={onEdit}
              variant="outline"
              fullWidth
              style={styles.editCallButton}
            />
          </View>
        )}
      </View>

      <View style={styles.channelsCard}>
        <Text style={styles.channelsTitle}>Accesos directos oficiales de CFE</Text>
        <Text style={styles.disclaimer}>{cfeDisclaimer}</Text>

        <View style={styles.channelRow}>
          <Text style={styles.channelName}>Línea telefónica CFE ({CFE_OFFICIAL_PHONE})</Text>
          <Text style={styles.channelDescription}>Atención gratuita 24/7 para reportar fallas.</Text>
          <View style={styles.channelButtons}>
            <Pressable accessibilityRole="button" onPress={handleCallCfe} style={styles.miniPrimary}>
              <Text style={styles.miniPrimaryText}>Llamar {CFE_OFFICIAL_PHONE}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => handleCopy(CFE_OFFICIAL_PHONE, `Número ${CFE_OFFICIAL_PHONE}`)}
              style={styles.miniOutline}
            >
              <Text style={styles.miniOutlineText}>Copiar número</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.channelRow}>
          <Text style={styles.channelName}>App CFE Contigo</Text>
          <Text style={styles.channelDescription}>Abre o descarga la app oficial desde Google Play Store.</Text>
          <View style={styles.channelButtons}>
            <Pressable accessibilityRole="button" onPress={handleOpenCfeApp} style={styles.miniPrimary}>
              <Text style={styles.miniPrimaryText}>Abrir / Descargar app</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.channelRow}>
          <Text style={styles.channelName}>Correo de atención CFE</Text>
          <Text style={styles.channelDetail}>{CFE_OFFICIAL_EMAIL}</Text>
          <View style={styles.channelButtons}>
            <Pressable accessibilityRole="button" onPress={handleOpenEmail} style={styles.miniPrimary}>
              <Text style={styles.miniPrimaryText}>Abrir correo</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => handleCopy(CFE_OFFICIAL_EMAIL, 'Correo de CFE')}
              style={styles.miniOutline}
            >
              <Text style={styles.miniOutlineText}>Copiar correo</Text>
            </Pressable>
          </View>
        </View>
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
    marginBottom: theme.spacing.md
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.section,
    fontWeight: '700'
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md
  },
  modeTab: {
    flex: 1,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.sm - 2,
    alignItems: 'center'
  },
  modeTabActive: {
    backgroundColor: theme.colors.navySelected
  },
  modeText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  modeTextActive: {
    color: theme.colors.surface
  },
  modeHint: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption + 1,
    lineHeight: 18,
    marginBottom: theme.spacing.sm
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
    lineHeight: 22
  },
  feedback: {
    color: theme.colors.accentGreen,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700',
    marginBottom: theme.spacing.sm
  },
  actions: {
    marginTop: theme.spacing.md,
    gap: theme.spacing.sm
  },
  callQuickRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md
  },
  callQuickBtn: {
    flex: 1,
    alignSelf: 'stretch',
    paddingHorizontal: theme.spacing.md
  },
  preCheckBox: {
    backgroundColor: theme.colors.food,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.warning,
    marginBottom: theme.spacing.md
  },
  preCheckTitle: {
    color: theme.colors.navy,
    fontSize: theme.typography.body,
    fontWeight: '700',
    marginBottom: theme.spacing.xs
  },
  preCheckItem: {
    color: theme.colors.text,
    fontSize: theme.typography.caption + 1,
    lineHeight: 19,
    marginTop: 2
  },
  stepCard: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.sm
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.sm
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm,
    marginTop: 1
  },
  stepNumber: {
    color: theme.colors.warning,
    fontSize: theme.typography.caption,
    fontWeight: '700'
  },
  stepPrompt: {
    flex: 1,
    color: theme.colors.text,
    fontSize: theme.typography.body - 1,
    fontWeight: '700',
    lineHeight: 20
  },
  sayBox: {
    backgroundColor: theme.colors.navy,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.md
  },
  sayLabel: {
    color: theme.colors.warning,
    fontSize: theme.typography.caption - 1,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: theme.spacing.xs
  },
  sayValue: {
    color: theme.colors.surface,
    fontSize: theme.typography.body,
    fontWeight: '600',
    lineHeight: 21
  },
  stepTip: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    lineHeight: 17,
    marginTop: theme.spacing.sm
  },
  editCallButton: {
    marginTop: theme.spacing.sm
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
    paddingVertical: theme.spacing.sm + 2,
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
  },
  channelButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm
  },
  miniPrimary: {
    backgroundColor: theme.colors.navy,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.sm
  },
  miniPrimaryText: {
    color: theme.colors.surface,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  miniOutline: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.sm
  },
  miniOutlineText: {
    color: theme.colors.navy,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  }
});
