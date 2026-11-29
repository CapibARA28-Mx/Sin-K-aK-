import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Action, FeatureHeader, Note, Panel, featureStyles } from '../../components/FeatureUI';
import { usePrototypeData } from '../../state/PrototypeContext';
import { theme } from '../../theme';

type Phase = 'Antes' | 'Durante' | 'Después';

const checklist = [
  { id: 'linterna', text: 'Linterna o lámpara y pilas disponibles' },
  { id: 'agua', text: 'Agua y alimentos no perecederos accesibles' },
  { id: 'contactos', text: 'Contactos importantes identificados' },
  { id: 'salud', text: 'Plan para necesidades de salud del hogar' },
  { id: 'encuentro', text: 'Punto de encuentro acordado con la familia' }
];

const guidance: Record<Phase, { title: string; text: string }[]> = {
  Antes: [
    { title: 'Prepara iluminación', text: 'Deja localizables linternas o lámparas con pilas. Evita depender de velas.' },
    { title: 'Acuerden un plan', text: 'Define cómo se comunicarán y dónde se encontrarán si no logran llamarse.' },
    { title: 'Ubica recursos', text: 'Ten a mano agua, alimentos no perecederos y los elementos esenciales de tu hogar.' }
  ],
  Durante: [
    { title: 'Usa iluminación segura', text: 'Prefiere linternas. Si usas velas, mantenlas lejos de telas y otros materiales inflamables y no las dejes sin vigilancia.' },
    { title: 'Evita riesgos eléctricos', text: 'No toques cables caídos o instalaciones dañadas. Aléjate y reporta el peligro a emergencias.' },
    { title: 'Cuida los equipos', text: 'Si es seguro hacerlo, desconecta aparatos sensibles y vuelve a conectarlos gradualmente cuando regrese la luz.' }
  ],
  Después: [
    { title: 'Reconecta con calma', text: 'Verifica que el suministro sea estable y reconecta los aparatos uno por uno.' },
    { title: 'Revisa daños', text: 'Si detectas cables dañados, chispas u olor a quemado, aléjate y busca ayuda especializada.' },
    { title: 'Actualiza tu plan', text: 'Anota qué recursos faltaron para estar mejor preparado la próxima vez.' }
  ]
};

export function SeguridadScreen({ onBack }: { onBack: () => void }) {
  const { completedSafetyItems, setCompletedSafetyItems } = usePrototypeData();
  const [phase, setPhase] = useState<Phase>('Durante');

  function toggleItem(id: string) {
    setCompletedSafetyItems(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  }

  async function callEmergency() {
    try { await Linking.openURL('tel:911'); }
    catch { Alert.alert('No se pudo abrir el teléfono', 'Marca 911 desde la aplicación de llamadas.'); }
  }

  return <View>
    <FeatureHeader label="Prevención" title="Seguridad" description="Consulta pasos sencillos para prepararte y reducir riesgos durante un apagón." onBack={onBack} />
    <Note tone="alert">Si hay fuego, un cable caído o una persona en peligro, aléjate del riesgo y llama a emergencias.</Note>
    <Action label="Abrir llamada al 911" onPress={callEmergency} />

    <Panel title="Qué hacer">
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
      <Text style={styles.source}>Fuentes: CENAPRED y Ready.gov, recomendaciones ante apagones.</Text>
    </Panel>

    <Panel title={`Preparación del hogar · ${completedSafetyItems.length}/${checklist.length}`}>
      <Text style={[featureStyles.muted, styles.intro]}>Marca lo que ya tienes listo. Puedes revisar esta lista antes de una interrupción.</Text>
      {checklist.map(item => <Pressable key={item.id} accessibilityRole="checkbox" accessibilityState={{ checked: completedSafetyItems.includes(item.id) }} onPress={() => toggleItem(item.id)} style={styles.checkRow}>
        <View style={[styles.checkbox, completedSafetyItems.includes(item.id) && styles.checked]}><Text style={styles.checkMark}>{completedSafetyItems.includes(item.id) ? '✓' : ''}</Text></View>
        <Text style={styles.checkText}>{item.text}</Text>
      </Pressable>)}
    </Panel>
  </View>;
}

const styles = StyleSheet.create({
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
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.md, borderTopWidth: 1, borderTopColor: theme.colors.border },
  checkbox: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: theme.colors.navySelected, alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: theme.colors.navySelected },
  checkMark: { color: theme.colors.surface, fontWeight: '700' },
  checkText: { color: theme.colors.text, fontSize: theme.typography.body, flex: 1, lineHeight: 21 }
});
