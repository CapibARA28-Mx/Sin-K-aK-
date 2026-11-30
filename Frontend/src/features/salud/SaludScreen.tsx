import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Action, FeatureHeader, Field, Note, Panel, featureStyles } from '../../components/FeatureUI';
import { HealthProfile, newId, usePrototypeData } from '../../state/PrototypeContext';
import { theme } from '../../theme';

export function SaludScreen({ onBack }: { onBack: () => void }) {
  const { healthProfiles, healthLoaded, healthError, retryHealthProfiles, saveHealthProfile, removeHealthProfile } = usePrototypeData();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [priority, setPriority] = useState('');
  const [medications, setMedications] = useState('');
  const [equipment, setEquipment] = useState('');
  const [plan, setPlan] = useState('');
  const [supportContact, setSupportContact] = useState('');
  const [supportPhone, setSupportPhone] = useState('');
  const [saving, setSaving] = useState(false);

  function clearForm() {
    setName(''); setPriority(''); setMedications(''); setEquipment(''); setPlan('');
    setSupportContact(''); setSupportPhone(''); setEditingId(null); setShowForm(false);
  }

  async function saveProfile() {
    if (!name.trim()) { Alert.alert('Falta el nombre', 'Escribe el nombre de la persona.'); return; }
    const previous = healthProfiles.find(item => item.id === editingId);
    const profile: HealthProfile = {
      id: editingId ?? newId(), name: name.trim(), priority: priority.trim(),
      medications: medications.trim(), equipment: equipment.trim(), plan: plan.trim(),
      supportContact: supportContact.trim(), supportPhone: supportPhone.trim(),
      equipmentReady: previous?.equipmentReady ?? false,
      medicationPlanReady: previous?.medicationPlanReady ?? false
    };
    setSaving(true);
    const saved = await saveHealthProfile(profile);
    setSaving(false);
    if (saved) clearForm();
  }

  function editProfile(profile: HealthProfile) {
    setEditingId(profile.id); setName(profile.name); setPriority(profile.priority);
    setMedications(profile.medications); setEquipment(profile.equipment); setPlan(profile.plan);
    setSupportContact(profile.supportContact); setSupportPhone(profile.supportPhone); setShowForm(true);
  }

  function removeProfile(id: string) {
    Alert.alert('Eliminar ficha', '¿Quieres quitar esta ficha de la lista?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => { void removeHealthProfile(id); } }
    ]);
  }

  async function callNumber(number: string) {
    try { await Linking.openURL(`tel:${number.replace(/[^+\d]/g, '')}`); }
    catch { Alert.alert('No se pudo abrir el teléfono', `Marca ${number} desde la aplicación de llamadas.`); }
  }

  async function togglePrepared(profile: HealthProfile, key: 'equipmentReady' | 'medicationPlanReady') {
    await saveHealthProfile({ ...profile, [key]: !profile[key] });
  }

  return <View>
    <FeatureHeader label="Prioridades del hogar" title="Salud" description="Consulta rápidamente quién necesita apoyo y el plan acordado para un apagón." onBack={onBack} />
    <Note tone="alert">Si una persona depende de un equipo médico eléctrico y está en riesgo, busca atención de emergencia. Sigue el plan indicado por su personal de salud.</Note>
    <Action label="Abrir llamada al 911" onPress={() => { void callNumber('911'); }} />

    <Panel title={`Personas registradas (${healthProfiles.length})`}>
      {!healthLoaded && !healthError && <Text style={featureStyles.muted}>Cargando fichas guardadas…</Text>}
      {healthError && <>
        <Text style={featureStyles.muted}>No se pudieron verificar todas las fichas guardadas. La lista está protegida para evitar cambios incompletos.</Text>
        <Action label="Reintentar carga" variant="secondary" onPress={retryHealthProfiles} />
      </>}
      {healthLoaded && healthProfiles.length === 0 && <Text style={featureStyles.muted}>Agrega a quienes tengan necesidades importantes durante un apagón.</Text>}
      {healthLoaded && healthProfiles.map(profile => <View key={profile.id} style={styles.profile}>
        <Text style={styles.name}>{profile.name}</Text>
        <Text style={styles.detail}>Prioridad: {profile.priority || 'Por definir'}</Text>
        <Text style={styles.detail}>Equipo eléctrico: {profile.equipment || 'No registrado'}</Text>
        <Text style={styles.detail}>Plan acordado: {profile.plan || 'Pendiente de registrar'}</Text>
        <Text style={styles.detail}>Apoyo: {profile.supportContact || 'Por definir'}{profile.supportPhone ? ` · ${profile.supportPhone}` : ''}</Text>
        {profile.supportPhone ? <Action label="Llamar a contacto de apoyo" variant="secondary" onPress={() => { void callNumber(profile.supportPhone); }} /> : null}
        {profile.medications ? <Text style={styles.detail}>Medicamentos importantes: {profile.medications}</Text> : null}
        <Text style={styles.subhead}>Preparación de esta persona</Text>
        {profile.equipment ? <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: profile.equipmentReady }} onPress={() => { void togglePrepared(profile, 'equipmentReady'); }} style={styles.checkRow}>
          <Text style={styles.check}>{profile.equipmentReady ? '☑' : '☐'}</Text><Text style={styles.checkText}>Plan para el equipo eléctrico confirmado</Text>
        </Pressable> : null}
        {profile.medications ? <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: profile.medicationPlanReady }} onPress={() => { void togglePrepared(profile, 'medicationPlanReady'); }} style={styles.checkRow}>
          <Text style={styles.check}>{profile.medicationPlanReady ? '☑' : '☐'}</Text><Text style={styles.checkText}>Plan para medicamentos confirmado</Text>
        </Pressable> : null}
        {!profile.equipment && !profile.medications && <Text style={featureStyles.muted}>Añade equipo o medicamentos si requieren un plan especial.</Text>}
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" onPress={() => editProfile(profile)}><Text style={styles.link}>Editar</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => removeProfile(profile.id)}><Text style={styles.remove}>Quitar</Text></Pressable>
        </View>
      </View>)}
      {!showForm && <Action label="+ Agregar persona" onPress={() => setShowForm(true)} variant="secondary" disabled={!healthLoaded} />}
      {showForm && healthLoaded && <View style={styles.form}>
        <Text style={featureStyles.sectionTitle}>{editingId ? 'Editar ficha' : 'Nueva ficha'}</Text>
        <Field label="Nombre *" value={name} onChangeText={setName} placeholder="Nombre o apodo" maxLength={80} />
        <Field label="Necesidad prioritaria" value={priority} onChangeText={setPriority} placeholder="Qué apoyo necesita" multiline maxLength={240} />
        <Field label="Medicamentos importantes" value={medications} onChangeText={setMedications} placeholder="Anota solo lo necesario" multiline maxLength={240} />
        <Field label="Equipo médico que usa electricidad" value={equipment} onChangeText={setEquipment} placeholder="Nombre del equipo, si aplica" maxLength={120} />
        <Field label="Plan acordado con personal de salud" value={plan} onChangeText={setPlan} placeholder="Qué hacer y a dónde acudir" multiline maxLength={300} />
        <Field label="Persona o servicio de apoyo" value={supportContact} onChangeText={setSupportContact} placeholder="Nombre o servicio" maxLength={80} />
        <Field label="Teléfono de apoyo" value={supportPhone} onChangeText={setSupportPhone} placeholder="Número para llamar" keyboardType="phone-pad" maxLength={25} />
        <Action label={saving ? 'Guardando…' : editingId ? 'Guardar cambios' : 'Guardar ficha'} onPress={() => { void saveProfile(); }} disabled={saving} />
        <Action label="Cancelar" onPress={clearForm} variant="secondary" />
      </View>}
    </Panel>

    <Panel title="Antes de un apagón">
      <Text style={styles.tip}>• Confirma con el personal de salud el plan para equipos eléctricos y medicamentos que necesiten refrigeración.</Text>
      <Text style={styles.tip}>• Comparte el plan con quien vaya a ayudar y mantén accesibles sus teléfonos.</Text>
      <Text style={styles.source}>Referencia: CDC · Prepare Your Health, Power Sources.</Text>
    </Panel>
  </View>;
}

const styles = StyleSheet.create({
  profile: { borderTopWidth: 1, borderTopColor: theme.colors.border, paddingTop: theme.spacing.md, marginTop: theme.spacing.md },
  name: { color: theme.colors.text, fontWeight: '700', fontSize: theme.typography.section, marginBottom: theme.spacing.sm },
  detail: { color: theme.colors.text, fontSize: theme.typography.body, lineHeight: 22, marginBottom: theme.spacing.xs },
  subhead: { color: theme.colors.text, fontWeight: '700', marginTop: theme.spacing.md, marginBottom: theme.spacing.sm },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingVertical: theme.spacing.sm },
  check: { color: theme.colors.navySelected, fontSize: 23 },
  checkText: { color: theme.colors.text, fontSize: theme.typography.body, flex: 1 },
  actions: { flexDirection: 'row', gap: theme.spacing.lg, marginVertical: theme.spacing.md },
  link: { color: theme.colors.navySelected, fontWeight: '700' },
  remove: { color: '#8A2626', fontWeight: '700' },
  form: { marginTop: theme.spacing.md },
  tip: { color: theme.colors.text, fontSize: theme.typography.body, lineHeight: 22, marginBottom: theme.spacing.sm },
  source: { color: theme.colors.textMuted, fontSize: theme.typography.caption, marginTop: theme.spacing.sm }
});
