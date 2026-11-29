import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Action, FeatureHeader, Field, Note, Panel, featureStyles } from '../../components/FeatureUI';
import { newId, usePrototypeData } from '../../state/PrototypeContext';
import { theme } from '../../theme';

export function SaludScreen({ onBack }: { onBack: () => void }) {
  const { healthProfiles, setHealthProfiles } = usePrototypeData();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [priority, setPriority] = useState('');
  const [medications, setMedications] = useState('');
  const [equipment, setEquipment] = useState('');
  const [plan, setPlan] = useState('');
  const hasEquipment = healthProfiles.some(profile => profile.equipment.trim());

  function clearForm() {
    setName(''); setPriority(''); setMedications(''); setEquipment(''); setPlan('');
    setEditingId(null); setShowForm(false);
  }

  function saveProfile() {
    if (!name.trim()) { Alert.alert('Falta el nombre', 'Escribe el nombre de la persona.'); return; }
    const profile = {
      id: editingId ?? newId(), name: name.trim(), priority: priority.trim(),
      medications: medications.trim(), equipment: equipment.trim(), plan: plan.trim()
    };
    setHealthProfiles(current => editingId ? current.map(item => item.id === editingId ? profile : item) : [...current, profile]);
    clearForm();
  }

  function editProfile(id: string) {
    const profile = healthProfiles.find(item => item.id === id);
    if (!profile) return;
    setEditingId(id); setName(profile.name); setPriority(profile.priority); setMedications(profile.medications);
    setEquipment(profile.equipment); setPlan(profile.plan); setShowForm(true);
  }

  function removeProfile(id: string) {
    Alert.alert('Eliminar ficha', '¿Quieres quitar esta ficha de la lista?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => setHealthProfiles(current => current.filter(item => item.id !== id)) }
    ]);
  }

  async function callEmergency() {
    try { await Linking.openURL('tel:911'); }
    catch { Alert.alert('No se pudo abrir el teléfono', 'Marca 911 desde la aplicación de llamadas.'); }
  }

  return <View>
    <FeatureHeader label="Prioridades del hogar" title="Salud" description="Ten a mano las necesidades importantes de cada persona ante una interrupción eléctrica." onBack={onBack} />
    <Note tone="alert">Si una persona depende de un equipo médico eléctrico y está en riesgo, busca atención de emergencia. Esta sección no sustituye indicaciones médicas.</Note>
    <Action label="Abrir llamada al 911" onPress={callEmergency} />

    {hasEquipment && <Panel title="Equipo médico registrado">
      <Text style={featureStyles.body}>Revisa el plan indicado por el personal de salud para cada equipo y contacta a la persona o servicio de apoyo que tengas previsto.</Text>
    </Panel>}

    <Panel title={`Personas registradas (${healthProfiles.length})`}>
      {healthProfiles.length === 0 && <Text style={featureStyles.muted}>Agrega a quienes tengan necesidades que deban considerarse durante un apagón.</Text>}
      {healthProfiles.map(profile => <View key={profile.id} style={styles.profile}>
        <Text style={styles.name}>{profile.name}</Text>
        {profile.priority ? <Text style={styles.detail}>Necesidad prioritaria: {profile.priority}</Text> : null}
        {profile.medications ? <Text style={styles.detail}>Medicamentos: {profile.medications}</Text> : null}
        {profile.equipment ? <Text style={styles.detail}>Equipo eléctrico: {profile.equipment}</Text> : null}
        {profile.plan ? <Text style={styles.detail}>Plan acordado: {profile.plan}</Text> : null}
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" onPress={() => editProfile(profile.id)}><Text style={styles.link}>Editar</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => removeProfile(profile.id)}><Text style={styles.remove}>Quitar</Text></Pressable>
        </View>
      </View>)}
      {!showForm && <Action label="+ Agregar persona" onPress={() => setShowForm(true)} variant="secondary" />}
      {showForm && <View style={styles.form}>
        <Text style={featureStyles.sectionTitle}>{editingId ? 'Editar ficha' : 'Nueva ficha'}</Text>
        <Field label="Nombre *" value={name} onChangeText={setName} placeholder="Nombre o apodo" />
        <Field label="Necesidad prioritaria" value={priority} onChangeText={setPriority} placeholder="Qué apoyo necesita" multiline />
        <Field label="Medicamentos importantes" value={medications} onChangeText={setMedications} placeholder="Anota solo lo necesario" multiline />
        <Field label="Equipo médico que usa electricidad" value={equipment} onChangeText={setEquipment} placeholder="Nombre del equipo, si aplica" />
        <Field label="Plan indicado o contacto de apoyo" value={plan} onChangeText={setPlan} placeholder="Plan acordado con personal de salud" multiline />
        <Action label={editingId ? 'Guardar cambios' : 'Guardar ficha'} onPress={saveProfile} />
        <Action label="Cancelar" onPress={clearForm} variant="secondary" />
      </View>}
    </Panel>

    <Panel title="Preparación básica">
      <Text style={styles.tip}>• Ten identificado cómo contactar al personal de salud que atiende a la persona.</Text>
      <Text style={styles.tip}>• Consulta con ese personal el plan para equipos eléctricos y medicamentos que requieran refrigeración.</Text>
      <Text style={styles.tip}>• Mantén accesible la información esencial para quien vaya a brindar apoyo.</Text>
      <Text style={styles.source}>Referencia: CDC, Prepare Your Health · Power Sources.</Text>
    </Panel>
  </View>;
}

const styles = StyleSheet.create({
  profile: { borderTopWidth: 1, borderTopColor: theme.colors.border, paddingTop: theme.spacing.md, marginTop: theme.spacing.md },
  name: { color: theme.colors.text, fontWeight: '700', fontSize: theme.typography.section, marginBottom: theme.spacing.sm },
  detail: { color: theme.colors.text, fontSize: theme.typography.body, lineHeight: 22, marginBottom: theme.spacing.xs },
  actions: { flexDirection: 'row', gap: theme.spacing.lg, marginVertical: theme.spacing.md },
  link: { color: theme.colors.navySelected, fontWeight: '700' },
  remove: { color: '#8A2626', fontWeight: '700' },
  form: { marginTop: theme.spacing.md },
  tip: { color: theme.colors.text, fontSize: theme.typography.body, lineHeight: 22, marginBottom: theme.spacing.sm },
  source: { color: theme.colors.textMuted, fontSize: theme.typography.caption, marginTop: theme.spacing.sm }
});
