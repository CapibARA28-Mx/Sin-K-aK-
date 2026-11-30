import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../../theme';
import { countries } from './countries';

type Props = {
  label: string;
  number: string;
  onNumberChange: (number: string) => void;
  countryCode: string;
  onCountryCodeChange: (code: string) => void;
};

export function PhoneNumberField({ label, number, onNumberChange, countryCode, onCountryCodeChange }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [customCode, setCustomCode] = useState('');
  const query = search.trim().toLocaleLowerCase('es');
  const filtered = countries.filter(country =>
    country.name.toLocaleLowerCase('es').includes(query) || country.code.includes(query)
  );

  function close() { setOpen(false); setSearch(''); setCustomCode(''); }

  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.inputRow}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Código de país ${countryCode}. Cambiar país`} onPress={() => setOpen(true)} style={styles.codeButton}>
        <Text style={styles.codeText}>{countryCode} ▾</Text>
      </Pressable>
      <TextInput
        accessibilityLabel="Número de teléfono"
        style={styles.input}
        value={number}
        onChangeText={onNumberChange}
        placeholder="Número de teléfono"
        placeholderTextColor={theme.colors.textMuted}
        keyboardType="phone-pad"
      />
    </View>
    <Modal visible={open} animationType="slide" onRequestClose={close}>
      <SafeAreaProvider><SafeAreaView style={styles.modal}>
        <View style={styles.modalHeader}>
          <Text style={styles.title}>Elegir país</Text>
          <Pressable accessibilityRole="button" onPress={close}><Text style={styles.close}>Cerrar</Text></Pressable>
        </View>
        <TextInput
          accessibilityLabel="Buscar país o código"
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar país o código"
          placeholderTextColor={theme.colors.textMuted}
          style={styles.search}
        />
        <FlatList
          data={filtered}
          keyExtractor={item => item.name}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => <Pressable
            accessibilityRole="button"
            onPress={() => { onCountryCodeChange(item.code); close(); }}
            style={styles.countryRow}
          ><Text style={styles.countryName}>{item.name}</Text><Text style={styles.countryCode}>{item.code}</Text></Pressable>}
          ListEmptyComponent={<Text style={styles.empty}>No encontramos ese país. Puedes escribir su código abajo.</Text>}
        />
        <View style={styles.custom}>
          <Text style={styles.customLabel}>¿No aparece tu país? Escribe su código</Text>
          <View style={styles.customRow}>
            <TextInput value={customCode} onChangeText={setCustomCode} keyboardType="phone-pad" placeholder="+34" placeholderTextColor={theme.colors.textMuted} style={styles.customInput} />
            <Pressable accessibilityRole="button" disabled={!/^\+[1-9]\d{0,2}$/.test(customCode)} onPress={() => { onCountryCodeChange(customCode); close(); }} style={styles.useButton}><Text style={styles.useText}>Usar</Text></Pressable>
          </View>
        </View>
      </SafeAreaView></SafeAreaProvider>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  field: { marginBottom: theme.spacing.md },
  label: { color: theme.colors.text, fontSize: theme.typography.body, fontWeight: '600', marginBottom: theme.spacing.sm },
  inputRow: { flexDirection: 'row', backgroundColor: theme.colors.background, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.sm, minHeight: 48 },
  codeButton: { minWidth: 76, paddingHorizontal: theme.spacing.sm, justifyContent: 'center', alignItems: 'center', borderRightWidth: 1, borderRightColor: theme.colors.border },
  codeText: { color: theme.colors.navy, fontSize: theme.typography.body, fontWeight: '700' },
  input: { flex: 1, minWidth: 0, paddingHorizontal: theme.spacing.md, color: theme.colors.text, fontSize: theme.typography.body },
  modal: { flex: 1, backgroundColor: theme.colors.surface, padding: theme.spacing.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.md },
  title: { color: theme.colors.text, fontSize: theme.typography.title, fontWeight: '700' },
  close: { color: theme.colors.navySelected, fontWeight: '700' },
  search: { backgroundColor: theme.colors.background, borderRadius: theme.radius.sm, borderWidth: 1, borderColor: theme.colors.border, paddingHorizontal: theme.spacing.md, minHeight: 48, color: theme.colors.text, marginBottom: theme.spacing.md },
  countryRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  countryName: { color: theme.colors.text, fontSize: theme.typography.body },
  countryCode: { color: theme.colors.navySelected, fontSize: theme.typography.body, fontWeight: '700' },
  empty: { color: theme.colors.textMuted, paddingVertical: theme.spacing.md },
  custom: { borderTopWidth: 1, borderTopColor: theme.colors.border, paddingTop: theme.spacing.md },
  customLabel: { color: theme.colors.text, fontWeight: '600', marginBottom: theme.spacing.sm },
  customRow: { flexDirection: 'row', gap: theme.spacing.sm },
  customInput: { flex: 1, backgroundColor: theme.colors.background, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.sm, paddingHorizontal: theme.spacing.md, minHeight: 44, color: theme.colors.text },
  useButton: { backgroundColor: theme.colors.navy, borderRadius: theme.radius.sm, paddingHorizontal: theme.spacing.lg, justifyContent: 'center' },
  useText: { color: theme.colors.surface, fontWeight: '700' }
});
