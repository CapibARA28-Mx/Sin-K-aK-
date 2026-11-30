import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ActionButton } from '../../../components/ActionButton';
import { StatusBadge } from '../../../components/StatusBadge';
import {
  quickFailurePresets,
  type OutageReportForm
} from '../../../mocks/reportes';
import { theme } from '../../../theme';

type Props = {
  form: OutageReportForm;
  onChangeField: <K extends keyof OutageReportForm>(field: K, value: OutageReportForm[K]) => void;
  onGenerateSummary: () => void;
  onReset: () => void;
};

export function ReportForm({ form, onChangeField, onGenerateSummary, onReset }: Props) {
  const [profileExpanded, setProfileExpanded] = useState(false);
  const hasProfileData = Boolean(form.numeroServicio.trim() || form.ubicacion.trim());

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: profileExpanded }}
        onPress={() => setProfileExpanded(prev => !prev)}
        style={styles.profileToggle}
      >
        <View style={styles.profileToggleLeft}>
          <View style={styles.sectionHeader}>
            <Text style={styles.profileTitle}>Datos de tu perfil (CFE)</Text>
            <StatusBadge
              label={hasProfileData ? 'Listo' : 'Por completar'}
              tone={hasProfileData ? 'info' : 'medium'}
            />
          </View>
          <Text style={styles.profileSummary} numberOfLines={1}>
            {hasProfileData
              ? `RPU: ${form.numeroServicio || 'Sin RPU'} · ${form.ubicacion || 'Sin dirección'}`
              : 'Toca aquí para agregar RPU, titular, dirección y teléfono'}
          </Text>
        </View>
        <Text style={styles.profileChevron}>
          {profileExpanded ? 'Ocultar ▲' : hasProfileData ? 'Editar ▼' : 'Completar ▼'}
        </Text>
      </Pressable>

      {profileExpanded && (
        <View style={styles.profileBody}>
          <Text style={styles.label}>Número de servicio / RPU (12 dígitos) *</Text>
          <TextInput
            value={form.numeroServicio}
            onChangeText={value => onChangeField('numeroServicio', value)}
            placeholder="Ej. 123456789012"
            placeholderTextColor={theme.colors.textMuted}
            keyboardType="number-pad"
            style={styles.input}
          />

          <View style={styles.row}>
            <View style={styles.halfField}>
              <Text style={styles.label}>Titular</Text>
              <TextInput
                value={form.titular}
                onChangeText={value => onChangeField('titular', value)}
                placeholder="Nombre del titular"
                placeholderTextColor={theme.colors.textMuted}
                style={styles.input}
              />
            </View>
            <View style={styles.halfField}>
              <Text style={styles.label}>Teléfono de contacto</Text>
              <TextInput
                value={form.telefonoContacto}
                onChangeText={value => onChangeField('telefonoContacto', value)}
                placeholder="10 dígitos"
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="phone-pad"
                style={styles.input}
              />
            </View>
          </View>

          <Text style={styles.label}>Dirección completa *</Text>
          <TextInput
            value={form.ubicacion}
            onChangeText={value => onChangeField('ubicacion', value)}
            placeholder="Calle, número, entre calles, colonia y C.P."
            placeholderTextColor={theme.colors.textMuted}
            style={styles.input}
          />

          <Text style={styles.label}>Referencia visual</Text>
          <TextInput
            value={form.referenciaVisual}
            onChangeText={value => onChangeField('referenciaVisual', value)}
            placeholder="Ej. Casa blanca junto a farmacia"
            placeholderTextColor={theme.colors.textMuted}
            style={styles.input}
          />
        </View>
      )}

      <View style={styles.divider} />

      <Text style={styles.title}>Datos de la interrupción eléctrica</Text>
      <Text style={styles.subtitle}>
        La fecha y hora de inicio se toman automáticamente si activaste el modo apagón, pero puedes editarlas.
      </Text>

      <View style={styles.row}>
        <View style={styles.halfField}>
          <Text style={styles.label}>Fecha *</Text>
          <TextInput
            value={form.fecha}
            onChangeText={value => onChangeField('fecha', value)}
            placeholder="DD/MM/AAAA"
            placeholderTextColor={theme.colors.textMuted}
            style={styles.input}
          />
        </View>
        <View style={styles.halfField}>
          <Text style={styles.label}>Hora de inicio *</Text>
          <TextInput
            value={form.horaInicio}
            onChangeText={value => onChangeField('horaInicio', value)}
            placeholder="HH:MM"
            placeholderTextColor={theme.colors.textMuted}
            style={styles.input}
          />
        </View>
      </View>

      <Text style={styles.label}>Duración estimada</Text>
      <TextInput
        value={form.duracionEstimada}
        onChangeText={value => onChangeField('duracionEstimada', value)}
        placeholder="Ej. 2 horas / Sigue sin luz"
        placeholderTextColor={theme.colors.textMuted}
        style={styles.input}
      />

      <Text style={styles.label}>Descripción de la falla *</Text>
      <View style={styles.presetsRow}>
        {quickFailurePresets.map(preset => {
          const selected = form.descripcionFalla === preset;
          return (
            <Pressable
              key={preset}
              accessibilityRole="button"
              onPress={() => onChangeField('descripcionFalla', preset)}
              style={[styles.presetChip, selected && styles.presetChipSelected]}
            >
              <Text style={[styles.presetText, selected && styles.presetTextSelected]}>
                {preset}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <TextInput
        value={form.descripcionFalla}
        onChangeText={value => onChangeField('descripcionFalla', value)}
        placeholder="Describe qué ocurrió (sin energía, chispazo, bajón...)"
        placeholderTextColor={theme.colors.textMuted}
        multiline
        numberOfLines={3}
        style={[styles.input, styles.multilineInput]}
      />

      <Text style={styles.label}>Observaciones</Text>
      <TextInput
        value={form.observaciones}
        onChangeText={value => onChangeField('observaciones', value)}
        placeholder="Ej. Hay personas que requieren equipo médico, poste cercano..."
        placeholderTextColor={theme.colors.textMuted}
        multiline
        numberOfLines={3}
        style={[styles.input, styles.multilineInput]}
      />

      <View style={styles.actions}>
        <ActionButton
          label="Preparar reporte (App / 071) →"
          onPress={onGenerateSummary}
          fullWidth
        />
        <ActionButton
          label="Restablecer datos"
          onPress={onReset}
          variant="outline"
          fullWidth
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  profileToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.sm + 4,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  profileToggleLeft: {
    flex: 1,
    marginRight: theme.spacing.sm
  },
  profileTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '700'
  },
  profileSummary: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    marginTop: theme.spacing.xs
  },
  profileChevron: {
    color: theme.colors.navySelected,
    fontSize: theme.typography.caption,
    fontWeight: '700'
  },
  profileBody: {
    marginTop: theme.spacing.sm
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.xs + 2
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.section,
    fontWeight: '700'
  },
  subtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption + 1,
    lineHeight: 18,
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.sm
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: theme.spacing.md
  },
  label: {
    color: theme.colors.text,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700',
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.xs
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.sm
  },
  halfField: {
    flex: 1
  },
  input: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 2,
    color: theme.colors.text,
    fontSize: theme.typography.body
  },
  multilineInput: {
    minHeight: 82,
    textAlignVertical: 'top'
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs + 2,
    marginBottom: theme.spacing.sm
  },
  presetChip: {
    paddingHorizontal: theme.spacing.sm + 4,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background
  },
  presetChipSelected: {
    backgroundColor: theme.colors.navy,
    borderColor: theme.colors.navy
  },
  presetText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '600'
  },
  presetTextSelected: {
    color: theme.colors.surface
  },
  actions: {
    marginTop: theme.spacing.lg,
    gap: theme.spacing.sm
  }
});
