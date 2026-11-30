import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Contact, requestPermissionsAsync } from 'expo-contacts';
import { Action, FeatureHeader, Field, Note, Panel, featureStyles } from '../../components/FeatureUI';
import { newId, usePrototypeData } from '../../state/PrototypeContext';
import { theme } from '../../theme';
import { PhoneNumberField } from './CountryCodePicker';
import { normalizePhoneNumber, splitPhoneNumber, toWhatsAppNumber } from './phoneNumber';

const templates = [
  { label: 'Estoy bien', text: 'Hola, hubo un apagón en mi zona. Estoy bien. Te avisaré cuando tenga más información.' },
  { label: 'Necesito apoyo', text: 'Hola, hubo un apagón en mi zona y necesito apoyo. ¿Puedes comunicarte conmigo cuando recibas este mensaje?' },
  { label: 'Punto de encuentro', text: 'Hola, hubo un apagón. Si no podemos comunicarnos, nos encontramos en el lugar que acordamos.' }
];
const VISIBLE_CONTACTS = 3;
const MAX_PRIORITY_CONTACTS = 5;

export function ComunicacionScreen({ onBack }: { onBack: () => void }) {
  const { contacts, setContacts, contactsLoaded, messageDraft, setMessageDraft, meetingPlace, setMeetingPlace } = usePrototypeData();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('');
  const [manualCountryCode, setManualCountryCode] = useState('+52');
  const [importCountryCode, setImportCountryCode] = useState('+52');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saveOptions, setSaveOptions] = useState<{ name: string; phone: string }[]>([]);
  const [saveChoice, setSaveChoice] = useState<string | null>(null);
  const [importNumber, setImportNumber] = useState('');
  const [showAllContacts, setShowAllContacts] = useState(false);
  const selected = contacts.find(contact => contact.id === selectedId);
  const isAtContactLimit = contacts.length >= MAX_PRIORITY_CONTACTS;
  const visibleContacts = showAllContacts ? contacts : contacts.slice(0, VISIBLE_CONTACTS);

  function clearForm() {
    setName(''); setPhone(''); setRelationship(''); setManualCountryCode('+52'); setEditingId(null); setShowForm(false);
  }

  function saveContact() {
    if (!editingId && isAtContactLimit) {
      Alert.alert('Lista completa', 'Puedes guardar hasta 5 contactos prioritarios. Quita uno para agregar otro.');
      return;
    }
    const fullNumber = normalizePhoneNumber(phone, manualCountryCode);
    if (!name.trim() || !fullNumber) {
      Alert.alert('Revisa el contacto', 'Escribe un nombre y un número válido con el código de país correcto.');
      return;
    }
    if (contacts.some(item => item.id !== editingId && normalizePhoneNumber(item.phone, '+52') === fullNumber)) {
      Alert.alert('Ya está en tu lista', 'Ese número ya figura entre tus contactos prioritarios.');
      return;
    }
    const contact = { id: editingId ?? newId(), name: name.trim(), phone: fullNumber, relationship: relationship.trim() };
    setContacts(current => editingId
      ? current.map(item => item.id === editingId ? contact : item)
      : current.length < MAX_PRIORITY_CONTACTS ? [...current, contact] : current);
    clearForm();
  }

  function editContact(id: string) {
    const contact = contacts.find(item => item.id === id);
    if (!contact) return;
    const parts = splitPhoneNumber(contact.phone);
    setEditingId(id); setName(contact.name); setPhone(parts.national); setManualCountryCode(parts.code);
    setRelationship(contact.relationship); setShowForm(true);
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
      const parts = splitPhoneNumber(choices[0].phone);
      setImportCountryCode(parts.code);
      setImportNumber(parts.national);
      setSaveOptions(choices);
      setSaveChoice(choices[0].phone);
    } catch {
      Alert.alert('No se pudieron abrir los contactos', 'Revisa el permiso de contactos e inténtalo de nuevo.');
    }
  }

  function saveFromPhone() {
    if (isAtContactLimit) {
      Alert.alert('Lista completa', 'Puedes guardar hasta 5 contactos prioritarios. Quita uno para agregar otro.');
      return;
    }
    const choice = saveOptions.find(option => option.phone === saveChoice);
    if (!choice) return;
    const normalizedPhone = normalizePhoneNumber(importNumber, importCountryCode);
    if (!normalizedPhone) {
      Alert.alert('Revisa el número', 'Elige el código de país correcto y verifica el número antes de guardarlo.');
      return;
    }
    if (contacts.some(contact => normalizePhoneNumber(contact.phone, '+52') === normalizedPhone)) {
      Alert.alert('Ya está en tu lista', 'Ese número ya figura entre tus contactos prioritarios.');
      return;
    }
    const id = newId();
    setContacts(current => current.length < MAX_PRIORITY_CONTACTS
      ? [...current, { id, name: choice.name, phone: normalizedPhone, relationship: '' }]
      : current);
    setSelectedId(id);
    setSaveOptions([]);
    setSaveChoice(null);
    setImportNumber('');
    setImportCountryCode('+52');
  }

  const preparedMessage = meetingPlace.trim() ? `${messageDraft.trim()} Punto acordado: ${meetingPlace.trim()}.` : messageDraft.trim();
  const smsNumber = selected ? normalizePhoneNumber(selected.phone, '+52') : null;
  const whatsAppNumber = smsNumber ? toWhatsAppNumber(smsNumber) : null;

  return <View>
    <FeatureHeader label="Preparación" title="Comunicación" description="Organiza tus contactos y prepara un mensaje claro para cuando necesites comunicarte." onBack={onBack} />

    <Panel title={`Contactos prioritarios (${contacts.length}/${MAX_PRIORITY_CONTACTS})`}>
      {!contactsLoaded && <Text style={featureStyles.muted}>Cargando contactos guardados...</Text>}
      {contactsLoaded && contacts.length === 0 && <Text style={featureStyles.muted}>Elige a una persona de tu agenda para tener su número a la mano.</Text>}
      {visibleContacts.map(contact => <View key={contact.id} style={styles.contact}>
        <View style={styles.contactHeading}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{contact.name.charAt(0).toUpperCase()}</Text></View>
          <View style={styles.contactInfo}><Text style={styles.name}>{contact.name}</Text><Text style={featureStyles.muted}>{contact.relationship || 'Contacto prioritario'} · {contact.phone}</Text></View>
        </View>
        <View style={styles.contactActions}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Llamar a ${contact.name}`} style={styles.callButton} onPress={() => openPhone(`tel:${normalizePhoneNumber(contact.phone, '+52') ?? contact.phone}`)}>
            <Text style={styles.callText}>Llamar</Text>
          </Pressable>
          <View style={styles.secondaryActions}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Editar a ${contact.name}`} style={styles.editButton} onPress={() => editContact(contact.id)}>
              <Text style={styles.editText}>Editar</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Quitar a ${contact.name}`} style={styles.removeButton} onPress={() => removeContact(contact.id)}>
              <Text style={styles.removeText}>Quitar</Text>
            </Pressable>
          </View>
        </View>
      </View>)}
      {contacts.length > VISIBLE_CONTACTS && <Pressable accessibilityRole="button" accessibilityState={{ expanded: showAllContacts }} onPress={() => setShowAllContacts(current => !current)} style={styles.showContactsButton}>
        <Text style={styles.showContactsText}>{showAllContacts ? 'Ver menos' : `Ver ${contacts.length - VISIBLE_CONTACTS} más`}</Text>
      </Pressable>}
      <View style={styles.addContacts}>
        {isAtContactLimit && <Text style={styles.limitText}>Ya tienes 5 contactos prioritarios. Quita uno si necesitas agregar otro.</Text>}
        <Action label="+ Agregar contacto del teléfono" onPress={pickPhoneContact} disabled={!contactsLoaded || isAtContactLimit} />
      </View>
      {saveOptions.length > 0 && <View style={styles.form}>
        <Text style={styles.recipientLabel}>Número de {saveOptions[0].name}</Text>
        {saveOptions.map((option, index) => <Pressable
          key={`${option.phone}-${index}`}
          accessibilityRole="radio"
          accessibilityState={{ selected: saveChoice === option.phone }}
          onPress={() => {
            const parts = splitPhoneNumber(option.phone);
            setSaveChoice(option.phone);
            setImportCountryCode(parts.code);
            setImportNumber(parts.national);
          }}
          style={[styles.recipient, saveChoice === option.phone && styles.recipientSelected]}
        >
          <View style={[styles.radio, saveChoice === option.phone && styles.radioSelected]} />
          <Text style={styles.name}>{splitPhoneNumber(option.phone).national}</Text>
        </Pressable>)}
        {saveChoice && <PhoneNumberField label="Número para guardar" number={importNumber} onNumberChange={setImportNumber} countryCode={importCountryCode} onCountryCodeChange={setImportCountryCode} />}
        <Action label="Guardar en la aplicación" onPress={saveFromPhone} disabled={!saveChoice} />
        <Action label="Cancelar" variant="secondary" onPress={() => { setSaveOptions([]); setSaveChoice(null); setImportNumber(''); setImportCountryCode('+52'); }} />
      </View>}
      {!showForm && <Action label="Agregar manualmente" onPress={() => setShowForm(true)} variant="secondary" disabled={!contactsLoaded || isAtContactLimit} />}
      {showForm && <View style={styles.form}>
        <Text style={featureStyles.sectionTitle}>{editingId ? 'Editar contacto' : 'Nuevo contacto'}</Text>
        <Field label="Nombre *" value={name} onChangeText={setName} placeholder="Nombre de la persona" />
        <PhoneNumberField label="Teléfono *" number={phone} onNumberChange={setPhone} countryCode={manualCountryCode} onCountryCodeChange={setManualCountryCode} />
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
      <Text style={styles.recipientLabel}>Elige un contacto guardado en la aplicación</Text>
      {contacts.length === 0 && <Text style={[featureStyles.muted, styles.intro]}>Agrega un contacto arriba para enviarle un mensaje.</Text>}
      {contacts.map(contact => <Pressable
        key={contact.id}
        accessibilityRole="radio"
        accessibilityState={{ selected: selectedId === contact.id }}
        onPress={() => setSelectedId(contact.id)}
        style={[styles.recipient, selectedId === contact.id && styles.recipientSelected]}
      >
        <View style={[styles.radio, selectedId === contact.id && styles.radioSelected]} />
        <View style={styles.contactInfo}><Text style={styles.name}>{contact.name}</Text><Text style={featureStyles.muted}>{contact.phone}</Text></View>
      </Pressable>)}
      {selected && <Text style={[featureStyles.muted, styles.intro]}>{smsNumber ? `SMS para ${selected.name}: ${smsNumber}` : 'Revisa el número o el código de país antes de abrir SMS.'}</Text>}
      <Action label="Abrir SMS" disabled={!smsNumber || !preparedMessage} onPress={() => openPhone(`sms:${smsNumber}?body=${encodeURIComponent(preparedMessage)}`)} />
      <Action label="Abrir WhatsApp" disabled={!whatsAppNumber || !preparedMessage} variant="secondary" onPress={() => openPhone(`https://wa.me/${whatsAppNumber}?text=${encodeURIComponent(preparedMessage)}`)} />
    </Panel>

    <Note tone="alert">SMS y llamadas dependen de la cobertura; WhatsApp requiere internet y que el destinatario tenga una cuenta. Tú decides si envías el mensaje.</Note>
  </View>;
}

const styles = StyleSheet.create({
  contact: { backgroundColor: theme.colors.background, borderColor: theme.colors.border, borderWidth: 1, borderRadius: theme.radius.md, padding: theme.spacing.md, marginBottom: theme.spacing.md },
  contactHeading: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: theme.colors.communication, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: theme.colors.navy, fontWeight: '700' },
  contactInfo: { flex: 1 },
  name: { color: theme.colors.text, fontSize: theme.typography.body, fontWeight: '700' },
  contactActions: { marginTop: theme.spacing.md },
  callButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.navy, borderRadius: theme.radius.sm },
  callText: { color: theme.colors.surface, fontSize: theme.typography.body, fontWeight: '700' },
  secondaryActions: { flexDirection: 'row', gap: theme.spacing.md, marginTop: theme.spacing.sm },
  editButton: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.lavender, borderRadius: theme.radius.sm },
  editText: { color: theme.colors.navy, fontSize: theme.typography.body, fontWeight: '700' },
  removeButton: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FCE7E7', borderRadius: theme.radius.sm },
  removeText: { color: '#8A2626', fontSize: theme.typography.body, fontWeight: '700' },
  addContacts: { borderTopColor: theme.colors.border, borderTopWidth: 1, paddingTop: theme.spacing.lg, marginTop: theme.spacing.sm },
  showContactsButton: { alignSelf: 'center', backgroundColor: theme.colors.lavender, borderRadius: theme.radius.lg, minHeight: 40, paddingHorizontal: theme.spacing.md, alignItems: 'center', justifyContent: 'center', marginTop: theme.spacing.sm },
  showContactsText: { color: theme.colors.navy, fontSize: theme.typography.body, fontWeight: '700' },
  limitText: { color: theme.colors.textMuted, fontSize: theme.typography.body, lineHeight: 21, marginBottom: theme.spacing.md },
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
