import { useState } from 'react';
import { Alert, Linking, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { Contact, requestPermissionsAsync } from 'expo-contacts';
import { Action, FeatureHeader, Field, Note, Panel, featureStyles } from '../../components/FeatureUI';
import { newId, usePrototypeData } from '../../state/PrototypeContext';
import { theme } from '../../theme';

const templates = [
  { label: 'Estoy bien', text: 'Hola, hubo un apagón en mi zona. Estoy bien. Te avisaré cuando tenga más información.' },
  { label: 'Necesito apoyo', text: 'Hola, hubo un apagón en mi zona y necesito apoyo. ¿Puedes comunicarte conmigo cuando recibas este mensaje?' },
  { label: 'Punto de encuentro', text: 'Hola, hubo un apagón. Si no podemos comunicarnos, nos encontramos en el lugar que acordamos.' }
];

export function ComunicacionScreen({ onBack }: { onBack: () => void }) {
  const { contacts, setContacts, messageDraft, setMessageDraft, meetingPlace, setMeetingPlace } = usePrototypeData();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [phoneContact, setPhoneContact] = useState<{ name: string; phone: string } | null>(null);
  const [phoneOptions, setPhoneOptions] = useState<{ name: string; phone: string }[]>([]);
  const selected = phoneContact ?? contacts.find(contact => contact.id === selectedId);

  function clearForm() {
    setName(''); setPhone(''); setRelationship(''); setEditingId(null); setShowForm(false);
  }

  function saveContact() {
    const digits = phone.replace(/[^0-9]/g, '');
    if (!name.trim() || digits.length < 8 || digits.length > 15) {
      Alert.alert('Revisa el contacto', 'Escribe un nombre y un teléfono de 8 a 15 dígitos.');
      return;
    }
    const contact = { id: editingId ?? newId(), name: name.trim(), phone: digits, relationship: relationship.trim() };
    setContacts(current => editingId ? current.map(item => item.id === editingId ? contact : item) : [...current, contact]);
    clearForm();
  }

  function editContact(id: string) {
    const contact = contacts.find(item => item.id === id);
    if (!contact) return;
    setEditingId(id); setName(contact.name); setPhone(contact.phone); setRelationship(contact.relationship); setShowForm(true);
  }

  function removeContact(id: string) {
    Alert.alert('Eliminar contacto', '¿Quieres quitarlo de esta lista?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => {
        setContacts(current => current.filter(contact => contact.id !== id));
        if (selectedId === id) setSelectedId(null);
      } }
    ]);
  }

  async function openPhone(url: string) {
    try { await Linking.openURL(url); }
    catch { Alert.alert('No se pudo abrir', 'Revisa si tu teléfono tiene una aplicación compatible.'); }
  }

  async function pickPhoneContact() {
    try {
      const permission = await requestPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Acceso a contactos', 'Permite el acceso a contactos en Android para elegir una persona de tu agenda.');
        return;
      }
      const contact = await Contact.presentPicker();
      if (!contact) return;
      const [givenName, familyName, phones] = await Promise.all([
        contact.getGivenName(), contact.getFamilyName(), contact.getPhones()
      ]);
      const contactName = [givenName, familyName].filter(Boolean).join(' ') || 'Contacto del teléfono';
      const choices = phones
        .filter(phone => Boolean(phone.number?.trim()))
        .map(phone => ({ name: contactName, phone: phone.number!.trim() }));
      if (choices.length === 0) {
        Alert.alert('Sin número', 'Este contacto no tiene un número de teléfono. Elige otro.');
        return;
      }
      setSelectedId(null);
      setPhoneOptions(choices.length > 1 ? choices : []);
      setPhoneContact(choices.length === 1 ? choices[0] : null);
    } catch {
      Alert.alert('No se pudieron abrir los contactos', 'Revisa el permiso de contactos e inténtalo de nuevo.');
    }
  }

  const preparedMessage = meetingPlace.trim() ? `${messageDraft.trim()} Punto acordado: ${meetingPlace.trim()}.` : messageDraft.trim();
  const smsNumber = selected?.phone.replace(/[^0-9+]/g, '') ?? '';

  return <View>
    <FeatureHeader label="Preparación" title="Comunicación" description="Organiza tus contactos y prepara un mensaje claro para cuando necesites comunicarte." onBack={onBack} />

    <Panel title={`Contactos prioritarios (${contacts.length})`}>
      {contacts.length === 0 && <Text style={featureStyles.muted}>Agrega a una persona de confianza para tener su número a la mano.</Text>}
      {contacts.map(contact => <View key={contact.id} style={styles.contact}>
        <View style={styles.contactHeading}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{contact.name.charAt(0).toUpperCase()}</Text></View>
          <View style={styles.contactInfo}><Text style={styles.name}>{contact.name}</Text><Text style={featureStyles.muted}>{contact.relationship || 'Contacto prioritario'} · {contact.phone}</Text></View>
        </View>
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" onPress={() => openPhone(`tel:${contact.phone}`)}><Text style={styles.link}>Llamar</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => editContact(contact.id)}><Text style={styles.link}>Editar</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => removeContact(contact.id)}><Text style={styles.remove}>Quitar</Text></Pressable>
        </View>
      </View>)}
      {!showForm && <Action label="+ Agregar contacto" onPress={() => setShowForm(true)} variant="secondary" />}
      {showForm && <View style={styles.form}>
        <Text style={featureStyles.sectionTitle}>{editingId ? 'Editar contacto' : 'Nuevo contacto'}</Text>
        <Field label="Nombre *" value={name} onChangeText={setName} placeholder="Nombre de la persona" />
        <Field label="Teléfono *" value={phone} onChangeText={setPhone} placeholder="Número con lada" keyboardType="phone-pad" />
        <Field label="Relación" value={relationship} onChangeText={setRelationship} placeholder="Familiar, vecino, amistad..." />
        <Action label={editingId ? 'Guardar cambios' : 'Guardar contacto'} onPress={saveContact} />
        <Action label="Cancelar" onPress={clearForm} variant="secondary" />
      </View>}
    </Panel>

    <Panel title="Preparar un mensaje">
      <Text style={[featureStyles.muted, styles.intro]}>Elige una base y ajusta el texto antes de abrir SMS o compartirlo.</Text>
      <View style={styles.templates}>{templates.map(template => <Pressable key={template.label} onPress={() => setMessageDraft(template.text)} style={styles.template}><Text style={styles.templateText}>{template.label}</Text></Pressable>)}</View>
      <Field label="Mensaje" value={messageDraft} onChangeText={setMessageDraft} multiline />
      <Field label="Punto de encuentro (opcional)" value={meetingPlace} onChangeText={setMeetingPlace} placeholder="Lugar acordado" />
      <Text style={styles.recipientLabel}>Destinatario del SMS</Text>
      <Action label="Elegir de los contactos del teléfono" onPress={pickPhoneContact} variant="secondary" />
      {phoneOptions.length > 0 && <Text style={styles.recipientLabel}>Elige un número de {phoneOptions[0].name}</Text>}
      {phoneOptions.map((option, index) => <Pressable
        key={`${option.phone}-${index}`}
        accessibilityRole="radio"
        accessibilityState={{ selected: phoneContact?.phone === option.phone }}
        onPress={() => { setPhoneContact(option); setPhoneOptions([]); }}
        style={styles.recipient}
      ><Text style={styles.name}>{option.phone}</Text></Pressable>)}
      {phoneContact && <Text style={[featureStyles.muted, styles.intro]}>Elegido del teléfono: {phoneContact.name} · {phoneContact.phone}</Text>}
      {contacts.length > 0 && <Text style={styles.recipientLabel}>O elige uno de tus contactos prioritarios</Text>}
      {contacts.map(contact => <Pressable
        key={contact.id}
        accessibilityRole="radio"
        accessibilityState={{ selected: selectedId === contact.id }}
        onPress={() => { setSelectedId(contact.id); setPhoneContact(null); setPhoneOptions([]); }}
        style={[styles.recipient, selectedId === contact.id && styles.recipientSelected]}
      >
        <View style={[styles.radio, selectedId === contact.id && styles.radioSelected]} />
        <View style={styles.contactInfo}><Text style={styles.name}>{contact.name}</Text><Text style={featureStyles.muted}>{contact.phone}</Text></View>
      </Pressable>)}
      <Action label="Abrir SMS" disabled={!smsNumber || !preparedMessage} onPress={() => openPhone(`sms:${smsNumber}?body=${encodeURIComponent(preparedMessage)}`)} />
      <Action label="Compartir mensaje" disabled={!preparedMessage} variant="secondary" onPress={() => Share.share({ message: preparedMessage }).catch(() => Alert.alert('No se pudo compartir', 'Inténtalo de nuevo.'))} />
    </Panel>

    <Note tone="alert">SMS y llamadas dependen de la cobertura y del teléfono. La app prepara el mensaje; tú decides si lo envías.</Note>
  </View>;
}

const styles = StyleSheet.create({
  contact: { borderTopColor: theme.colors.border, borderTopWidth: 1, paddingTop: theme.spacing.md, marginTop: theme.spacing.md },
  contactHeading: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: theme.colors.communication, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: theme.colors.navy, fontWeight: '700' },
  contactInfo: { flex: 1 },
  name: { color: theme.colors.text, fontSize: theme.typography.body, fontWeight: '700' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md, marginTop: theme.spacing.md, marginBottom: theme.spacing.sm },
  link: { color: theme.colors.navySelected, fontWeight: '700' },
  remove: { color: '#8A2626', fontWeight: '700' },
  form: { marginTop: theme.spacing.md },
  intro: { marginBottom: theme.spacing.md },
  templates: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  template: { backgroundColor: theme.colors.lavender, paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm, borderRadius: theme.radius.lg },
  templateText: { color: theme.colors.navy, fontWeight: '600' },
  recipientLabel: { color: theme.colors.text, fontSize: theme.typography.body, fontWeight: '700', marginBottom: theme.spacing.sm },
  recipient: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.sm, padding: theme.spacing.md, marginBottom: theme.spacing.sm },
  recipientSelected: { borderColor: theme.colors.navySelected, backgroundColor: theme.colors.background },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: theme.colors.navySelected },
  radioSelected: { backgroundColor: theme.colors.navySelected, borderWidth: 5, borderColor: theme.colors.lavenderStrong }
});
