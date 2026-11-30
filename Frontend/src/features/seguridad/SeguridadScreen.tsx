import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Action, FeatureHeader, Field, Panel, featureStyles } from '../../components/FeatureUI';
import { newId, usePrototypeData } from '../../state/PrototypeContext';
import { theme } from '../../theme';

type Phase = 'Antes' | 'Durante' | 'Después';
type Scenario = 'apagón' | 'humo' | 'cable';

const scenarios: Record<Scenario, { label: string; title: string; steps: string[]; emergency: boolean }> = {
  apagón: {
    label: 'Solo se fue la luz', title: 'Apagón sin peligro visible', emergency: false,
    steps: ['Usa una linterna y revisa si alguien del hogar necesita apoyo inmediato.', 'Consulta tu plan y ubica los recursos preparados.', 'Si estás en México, reporta la falla eléctrica a CFE al 071.']
  },
  humo: {
    label: 'Chispas o humo', title: 'Posible incendio o daño eléctrico', emergency: true,
    steps: ['Aléjate de la instalación o aparato y avisa a las demás personas.', 'No toques cables ni equipos dañados.', 'Si hay fuego o peligro para una persona, llama al 911 desde un lugar seguro.']
  },
  cable: {
    label: 'Cable caído', title: 'Cable eléctrico en el suelo', emergency: true,
    steps: ['Mantente lejos del cable y de cualquier objeto que esté en contacto con él.', 'No intentes moverlo ni pasar por encima.', 'Avisa a emergencias al 911 desde una zona segura.']
  }
};

const guidance: Record<Phase, { title: string; text: string }[]> = {
  Antes: [
    { title: 'Prepara iluminación', text: 'Deja localizables linternas o lámparas con pilas.' },
    { title: 'Acuerden un plan', text: 'Define cómo se comunicarán y dónde se encontrarán si no logran llamarse.' },
    { title: 'Ubica recursos', text: 'Ten a mano agua, alimentos no perecederos y lo esencial para tu hogar.' }
  ],
  Durante: [
    { title: 'Usa iluminación segura', text: 'Prefiere linternas. Evita velas si es posible.' },
    { title: 'Evita riesgos eléctricos', text: 'No toques cables caídos o instalaciones dañadas. Aléjate y reporta el peligro.' },
    { title: 'Cuida los equipos', text: 'Si es seguro hacerlo, desconecta aparatos sensibles.' }
  ],
  Después: [
    { title: 'Reconecta con calma', text: 'Verifica que el suministro sea estable y reconecta los aparatos gradualmente.' },
    { title: 'Revisa daños', text: 'Si detectas cables dañados, chispas u olor a quemado, aléjate y busca ayuda especializada.' },
    { title: 'Actualiza tu plan', text: 'Anota qué recursos faltaron para estar mejor preparado la próxima vez.' }
  ]
};

export function SeguridadScreen({ onBack }: { onBack: () => void }) {
  const { safetyItems, safetyLoaded, safetyError, setSafetyItems } = usePrototypeData();
  const [phase, setPhase] = useState<Phase>('Durante');
  const [scenario, setScenario] = useState<Scenario>('apagón');
  const [newResource, setNewResource] = useState('');
  const readyCount = safetyItems.filter(item => item.ready).length;

  async function callNumber(number: string) {
    try { await Linking.openURL(`tel:${number}`); }
    catch { Alert.alert('No se pudo abrir el teléfono', `Marca ${number} desde la aplicación de llamadas.`); }
  }

  function addResource() {
    const label = newResource.trim();
    if (!label) return;
    setSafetyItems(current => [...current, { id: newId(), label, location: '', ready: false }]);
    setNewResource('');
  }

  function removeResource(id: string) {
    Alert.alert('Quitar recurso', '¿Quieres eliminarlo del plan del hogar?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Quitar', style: 'destructive', onPress: () => setSafetyItems(current => current.filter(item => item.id !== id)) }
    ]);
  }

  return <View>
    <FeatureHeader label="Prevención" title="Seguridad" description="Elige lo que está ocurriendo y consulta los pasos más útiles para tu hogar." onBack={onBack} />
    <Panel title="¿Qué está pasando?">
      <View style={styles.scenarios}>
        {(Object.keys(scenarios) as Scenario[]).map(id => <Pressable key={id} accessibilityRole="button"
          accessibilityState={{ selected: scenario === id }} onPress={() => setScenario(id)}
          style={[styles.scenarioButton, scenario === id && styles.selectedScenario]}>
          <Text style={[styles.scenarioText, scenario === id && styles.selectedScenarioText]}>{scenarios[id].label}</Text>
        </Pressable>)}
      </View>
      <Text style={styles.guideTitle}>{scenarios[scenario].title}</Text>
      {scenarios[scenario].steps.map((step, index) => <Text key={step} style={styles.step}>{index + 1}. {step}</Text>)}
      <Action label={scenarios[scenario].emergency ? 'Abrir llamada al 911' : 'Reportar a CFE · 071'} onPress={() => { void callNumber(scenarios[scenario].emergency ? '911' : '071'); }} />
      {!scenarios[scenario].emergency && <Text style={featureStyles.muted}>Si aparece fuego, un cable caído o una persona está en peligro, cambia a la situación correspondiente y llama a emergencias.</Text>}
    </Panel>

    <Panel title={`Plan del hogar · ${readyCount}/${safetyItems.length} listos`}>
      {!safetyLoaded && !safetyError && <Text style={featureStyles.muted}>Cargando plan guardado…</Text>}
      {safetyError && <Text style={featureStyles.muted}>No se pudo abrir el plan guardado. Reinicia la app para volver a intentarlo.</Text>}
      {safetyLoaded && <>
      <Text style={[featureStyles.muted, styles.intro]}>Marca lo preparado y anota dónde está para encontrarlo sin luz.</Text>
      {safetyItems.map(item => <View key={item.id} style={styles.resource}>
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: item.ready }}
          onPress={() => setSafetyItems(current => current.map(entry => entry.id === item.id ? { ...entry, ready: !entry.ready } : entry))}
          style={styles.checkRow}>
          <View style={[styles.checkbox, item.ready && styles.checked]}><Text style={styles.checkMark}>{item.ready ? '✓' : ''}</Text></View>
          <Text style={styles.checkText}>{item.label}</Text>
        </Pressable>
        <Field label={`Dónde está: ${item.label}`} value={item.location} placeholder="Lugar o persona responsable"
          onChangeText={location => setSafetyItems(current => current.map(entry => entry.id === item.id ? { ...entry, location } : entry))} />
        <Pressable accessibilityRole="button" onPress={() => removeResource(item.id)}><Text style={styles.remove}>Quitar del plan</Text></Pressable>
      </View>)}
      <Field label="Otro recurso del hogar" value={newResource} onChangeText={setNewResource} placeholder="Ej. radio de pilas" />
      <Action label="+ Agregar recurso" variant="secondary" onPress={addResource} />
      </>}
    </Panel>

    <Panel title="Guía por momento">
      <View style={styles.tabs}>
        {(['Antes', 'Durante', 'Después'] as Phase[]).map(option => <Pressable
          key={option} accessibilityRole="tab" accessibilityState={{ selected: phase === option }}
          onPress={() => setPhase(option)} style={[styles.tab, phase === option && styles.activeTab]}
        ><Text style={[styles.tabText, phase === option && styles.activeTabText]}>{option}</Text></Pressable>)}
      </View>
      {guidance[phase].map((item, index) => <View key={item.title} style={[styles.guide, index > 0 && styles.guideBorder]}>
        <Text style={styles.guideTitle}>{item.title}</Text>
        <Text style={featureStyles.body}>{item.text}</Text>
      </View>)}
      <Text style={styles.source}>Fuentes: CENAPRED, CFE y Ready.gov.</Text>
    </Panel>
  </View>;
}

const styles = StyleSheet.create({
  scenarios: { gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  scenarioButton: { borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.sm, padding: theme.spacing.md, backgroundColor: theme.colors.background },
  selectedScenario: { backgroundColor: theme.colors.navy, borderColor: theme.colors.navy },
  scenarioText: { color: theme.colors.text, fontSize: theme.typography.body, fontWeight: '700' },
  selectedScenarioText: { color: theme.colors.surface },
  step: { color: theme.colors.text, fontSize: theme.typography.body, lineHeight: 22, marginBottom: theme.spacing.sm },
  tabs: { flexDirection: 'row', backgroundColor: theme.colors.background, borderRadius: theme.radius.sm, padding: theme.spacing.xs, marginBottom: theme.spacing.md },
  tab: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radius.sm },
  activeTab: { backgroundColor: theme.colors.navy },
  tabText: { color: theme.colors.text, fontSize: theme.typography.body, fontWeight: '600' },
  activeTabText: { color: theme.colors.surface },
  guide: { paddingVertical: theme.spacing.md },
  guideBorder: { borderTopWidth: 1, borderTopColor: theme.colors.border },
  guideTitle: { color: theme.colors.text, fontSize: theme.typography.body, fontWeight: '700', marginBottom: theme.spacing.xs },
  source: { color: theme.colors.textMuted, fontSize: theme.typography.caption, marginTop: theme.spacing.md },
  intro: { marginBottom: theme.spacing.md },
  resource: { borderTopWidth: 1, borderTopColor: theme.colors.border, paddingTop: theme.spacing.sm, marginTop: theme.spacing.sm, marginBottom: theme.spacing.md },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.md },
  checkbox: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: theme.colors.navySelected, alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: theme.colors.navySelected },
  checkMark: { color: theme.colors.surface, fontWeight: '700' },
  checkText: { color: theme.colors.text, fontSize: theme.typography.body, flex: 1, lineHeight: 21 },
  remove: { color: '#8A2626', fontWeight: '700', marginBottom: theme.spacing.sm }
});
