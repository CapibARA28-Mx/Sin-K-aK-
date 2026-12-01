import { Ionicons } from '@expo/vector-icons';
import { randomUUID } from 'expo-crypto';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { ActionButton } from '../../../components/ActionButton';
import {
  buildOrderedFoodImagePath,
  isSupabaseConfigured,
  uploadImageToBucket
} from '../../../lib/supabase';
import {
  foodPriorityMeta,
  type FoodPriority,
  type FoodStorage,
  type HouseholdFoodItem
} from '../../../mocks/alimentos';
import {
  calculateShelfLifeStats,
  formatShortDate,
  getSuggestedShelfLifeDays,
  parseDDMMYYYY,
  usdaFoodCatalog,
  type FoodCatalogItem
} from '../../../mocks/foodCatalog';
import {
  searchOpenFoodFacts,
  type OpenFoodFactsProduct
} from '../../../services/openFoodFacts';
import { fetchFoodCatalogFromSupabase } from '../../../services/supabaseSync';
import { theme } from '../../../theme';

type ModalStep = 'choose' | 'search' | 'form';
type DateInputMode = 'dias' | 'fecha';

const priorityOptions: FoodPriority[] = ['alta', 'media', 'baja'];
const storageOptions: FoodStorage[] = ['Refrigerador', 'Congelador'];

type Props = {
  visible: boolean;
  onClose: () => void;
  onSave: (item: HouseholdFoodItem) => void;
};

export function AddFoodModal({ visible, onClose, onSave }: Props) {
  const [step, setStep] = useState<ModalStep>('choose');
  const [catalog, setCatalog] = useState<FoodCatalogItem[]>(usdaFoodCatalog);
  const [searchQuery, setSearchQuery] = useState('');
  const [onlineResults, setOnlineResults] = useState<OpenFoodFactsProduct[]>([]);
  const [searchingOnline, setSearchingOnline] = useState(false);
  const [onlineMessage, setOnlineMessage] = useState('');

  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [localImageUri, setLocalImageUri] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [priority, setPriority] = useState<FoodPriority>('alta');
  const [storage, setStorage] = useState<FoodStorage>('Refrigerador');
  const [shelfLifeDays, setShelfLifeDays] = useState('7');
  const [dateMode, setDateMode] = useState<DateInputMode>('dias');
  const [daysInStorage, setDaysInStorage] = useState('0');
  const [purchaseDate, setPurchaseDate] = useState(() => formatShortDate(new Date()));
  const [selectedCatalog, setSelectedCatalog] = useState<FoodCatalogItem | null>(null);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    void fetchFoodCatalogFromSupabase().then(remoteCatalog => {
      if (active && remoteCatalog && remoteCatalog.length > 0) {
        setCatalog(remoteCatalog);
      }
    });
    return () => {
      active = false;
    };
  }, [visible]);

  const resetAll = () => {
    setStep('choose');
    setSearchQuery('');
    setOnlineResults([]);
    setOnlineMessage('');
    setName('');
    setNote('');
    setImageUrl('');
    setLocalImageUri(null);
    setUploadingImage(false);
    setPriority('alta');
    setStorage('Refrigerador');
    setShelfLifeDays('7');
    setDateMode('dias');
    setDaysInStorage('0');
    setPurchaseDate(formatShortDate(new Date()));
    setSelectedCatalog(null);
  };

  const handleClose = () => {
    resetAll();
    onClose();
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const catalogMatches = normalizedQuery
    ? catalog.filter(
        entry =>
          entry.name.toLowerCase().includes(normalizedQuery) ||
          entry.category.toLowerCase().includes(normalizedQuery)
      )
    : catalog;

  const computeElapsedDays = (): number => {
    if (dateMode === 'dias') {
      const parsed = Number(daysInStorage);
      return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
    }
    const parsedDate = parseDDMMYYYY(purchaseDate);
    if (!parsedDate) return 0;
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const diffMs = todayStart.getTime() - parsedDate.getTime();
    return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  };

  const parsedShelfDays = Math.max(1, Number(shelfLifeDays) || 7);
  const previewStats = calculateShelfLifeStats(parsedShelfDays, computeElapsedDays());

  const handleSelectCatalog = (entry: FoodCatalogItem) => {
    setSelectedCatalog(entry);
    setName(entry.name);
    setPriority(entry.defaultPriority);
    setImageUrl(entry.imageUrl);
    setNote(entry.tip);
    setShelfLifeDays(String(getSuggestedShelfLifeDays(entry, storage)));
    setStep('form');
  };

  const handleSelectOnline = (product: OpenFoodFactsProduct) => {
    setSelectedCatalog(null);
    const cleanBrand =
      product.brand && product.brand !== 'Open Food Facts' ? product.brand : '';
    setName(cleanBrand ? `${product.name} · ${cleanBrand}` : product.name);
    setImageUrl(product.imageUrl ?? '');
    setStep('form');
  };

  const handleOpenCustomForm = () => {
    setSelectedCatalog(null);
    setName('');
    setNote('');
    setImageUrl('');
    setShelfLifeDays('7');
    setStep('form');
  };

  const handleStorageChange = (nextStorage: FoodStorage) => {
    setStorage(nextStorage);
    if (selectedCatalog) {
      setShelfLifeDays(String(getSuggestedShelfLifeDays(selectedCatalog, nextStorage)));
    }
  };

  const handleSearchOnline = async () => {
    if (searchQuery.trim().length < 2) {
      setOnlineMessage('Escribe al menos 2 letras para buscar en línea.');
      return;
    }
    setSearchingOnline(true);
    setOnlineMessage('');
    const results = await searchOpenFoodFacts(searchQuery);
    setOnlineResults(results);
    setSearchingOnline(false);
    if (results.length === 0) {
      setOnlineMessage(
        'Sin resultados en línea o sin conexión. Puedes elegir de la lista común o agregarlo personalizado.'
      );
    }
  };

  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permiso necesario',
        'Necesitamos acceso a tu galería para seleccionar una foto del alimento.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.75
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setLocalImageUri(result.assets[0].uri);
      setImageUrl('');
    }
  };

  const handleSubmit = async () => {
    const trimmed = name.trim();
    if (!trimmed || uploadingImage) return;

    const itemId = randomUUID();
    let finalImageUrl = imageUrl.trim() || undefined;

    if (localImageUri) {
      if (isSupabaseConfigured) {
        setUploadingImage(true);
        try {
          const orderedPath = buildOrderedFoodImagePath(storage, trimmed, itemId);
          const uploadedUrl = await uploadImageToBucket(localImageUri, orderedPath);
          finalImageUrl = uploadedUrl ?? localImageUri;
        } catch (err) {
          const reason = err instanceof Error ? err.message : 'Error de red o permisos';
          Alert.alert(
            'Imagen guardada solo en este teléfono',
            `No se pudo subir al bucket (${reason}). Se guardó localmente.`
          );
          finalImageUrl = localImageUri;
        } finally {
          setUploadingImage(false);
        }
      } else {
        finalImageUrl = localImageUri;
      }
    }

    onSave({
      id: itemId,
      name: trimmed,
      storage,
      priority,
      note: note.trim(),
      reviewed: false,
      imageUrl: finalImageUrl,
      shelfLifeDays: parsedShelfDays,
      daysInStorage: computeElapsedDays(),
      recordedAt: new Date().toISOString(),
      purchaseDate: dateMode === 'fecha' ? purchaseDate.trim() : undefined
    });

    handleClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          accessibilityRole="button"
          accessibilityLabel="Cerrar ventana"
          onPress={handleClose}
        />

        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            {step !== 'choose' ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setStep(step === 'form' && selectedCatalog ? 'search' : 'choose')}
                style={styles.backIconBtn}
              >
                <Ionicons name="arrow-back" size={20} color={theme.colors.navy} />
              </Pressable>
            ) : (
              <View style={styles.headerSpacer} />
            )}

            <Text style={styles.sheetTitle}>
              {step === 'choose'
                ? 'Agregar alimento'
                : step === 'search'
                  ? 'Buscar alimento'
                  : 'Detalles del alimento'}
            </Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              onPress={handleClose}
              style={styles.closeBtn}
            >
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {step === 'choose' && (
              <View style={styles.choiceList}>
                <Text style={styles.choiceSubtitle}>
                  Elige cómo deseas registrar tu alimento:
                </Text>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => setStep('search')}
                  style={({ pressed }) => [styles.choiceCard, pressed && styles.pressed]}
                >
                  <View style={[styles.choiceIcon, { backgroundColor: theme.colors.food }]}>
                    <Ionicons name="search-outline" size={24} color={theme.colors.navy} />
                  </View>
                  <View style={styles.choiceInfo}>
                    <Text style={styles.choiceTitle}>Buscar alimento común</Text>
                    <Text style={styles.choiceDesc}>
                      Elige de la lista con durabilidad guía o busca en línea para llenar los datos automáticamente.
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  onPress={handleOpenCustomForm}
                  style={({ pressed }) => [styles.choiceCard, pressed && styles.pressed]}
                >
                  <View style={[styles.choiceIcon, { backgroundColor: theme.colors.lavender }]}>
                    <Ionicons name="create-outline" size={24} color={theme.colors.navy} />
                  </View>
                  <View style={styles.choiceInfo}>
                    <Text style={styles.choiceTitle}>Agregar alimento personalizado</Text>
                    <Text style={styles.choiceDesc}>
                      Escribe manualmente el nombre, durabilidad, fecha de compra e imagen si lo deseas.
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
                </Pressable>
              </View>
            )}

            {step === 'search' && (
              <View>
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Buscar ej. leche, pollo, queso, yogur..."
                  placeholderTextColor={theme.colors.textMuted}
                  style={styles.input}
                />

                <View style={styles.onlineRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={handleSearchOnline}
                    style={styles.onlineButton}
                  >
                    <Text style={styles.onlineButtonText}>
                      {searchingOnline ? 'Buscando...' : 'Buscar en línea'}
                    </Text>
                  </Pressable>
                  {searchingOnline && <ActivityIndicator size="small" color={theme.colors.navy} />}
                </View>

                {onlineMessage !== '' && <Text style={styles.onlineMsg}>{onlineMessage}</Text>}

                {onlineResults.length > 0 && (
                  <View style={styles.resultsBlock}>
                    <Text style={styles.resultsLabel}>RESULTADOS EN LÍNEA</Text>
                    {onlineResults.map(product => (
                      <Pressable
                        key={product.id}
                        accessibilityRole="button"
                        onPress={() => handleSelectOnline(product)}
                        style={styles.catalogRow}
                      >
                        {product.imageUrl ? (
                          <Image source={{ uri: product.imageUrl }} style={styles.catalogThumb} />
                        ) : (
                          <View style={styles.catalogThumbPlaceholder}>
                            <Ionicons
                              name="restaurant-outline"
                              size={18}
                              color={theme.colors.navy}
                            />
                          </View>
                        )}
                        <View style={styles.catalogInfo}>
                          <Text style={styles.catalogName}>{product.name}</Text>
                          {product.brand !== 'Open Food Facts' && (
                            <Text style={styles.catalogMeta}>{product.brand}</Text>
                          )}
                        </View>
                        <Text style={styles.pickText}>Usar</Text>
                      </Pressable>
                    ))}
                  </View>
                )}

                <View style={styles.resultsBlock}>
                  <Text style={styles.resultsLabel}>
                    {normalizedQuery ? 'COINCIDENCIAS' : 'ALIMENTOS COMUNES'}
                  </Text>
                  {catalogMatches.map(entry => (
                    <Pressable
                      key={entry.id}
                      accessibilityRole="button"
                      onPress={() => handleSelectCatalog(entry)}
                      style={styles.catalogRow}
                    >
                      <Image source={{ uri: entry.imageUrl }} style={styles.catalogThumb} />
                      <View style={styles.catalogInfo}>
                        <Text style={styles.catalogName}>{entry.name}</Text>
                        <Text style={styles.catalogMeta}>
                          {entry.category} · Refri: {entry.refrigeratorDays} d
                          {entry.freezerDays > 0 ? ` · Cong: ${entry.freezerDays} d` : ''}
                        </Text>
                      </View>
                      <Text style={styles.pickText}>Elegir</Text>
                    </Pressable>
                  ))}
                </View>

                <ActionButton
                  label="No está en la lista · Agregar personalizado"
                  onPress={handleOpenCustomForm}
                  variant="outline"
                  fullWidth
                  style={styles.customFallbackBtn}
                />
              </View>
            )}

            {step === 'form' && (
              <View>
                <Text style={styles.fieldLabel}>Nombre del alimento *</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Ej. Queso fresco, pollo, leche..."
                  placeholderTextColor={theme.colors.textMuted}
                  style={styles.input}
                />

                <Text style={styles.fieldLabel}>Ubicación</Text>
                <View style={styles.chipsRow}>
                  {storageOptions.map(option => (
                    <Pressable
                      key={option}
                      accessibilityRole="button"
                      onPress={() => handleStorageChange(option)}
                      style={[styles.chip, storage === option && styles.chipSelected]}
                    >
                      <Text style={[styles.chipText, storage === option && styles.chipTextSelected]}>
                        {option}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <View style={styles.row}>
                  <View style={styles.halfField}>
                    <Text style={styles.fieldLabel}>Durabilidad con luz (días)</Text>
                    <TextInput
                      value={shelfLifeDays}
                      onChangeText={setShelfLifeDays}
                      keyboardType="number-pad"
                      placeholder="Ej. 7"
                      placeholderTextColor={theme.colors.textMuted}
                      style={styles.input}
                    />
                  </View>
                  <View style={styles.halfField}>
                    <Text style={styles.fieldLabel}>
                      {dateMode === 'dias' ? 'Días ya en refri' : 'Fecha compra'}
                    </Text>
                    {dateMode === 'dias' ? (
                      <TextInput
                        value={daysInStorage}
                        onChangeText={setDaysInStorage}
                        keyboardType="number-pad"
                        placeholder="0"
                        placeholderTextColor={theme.colors.textMuted}
                        style={styles.input}
                      />
                    ) : (
                      <TextInput
                        value={purchaseDate}
                        onChangeText={setPurchaseDate}
                        placeholder="DD/MM/AAAA"
                        placeholderTextColor={theme.colors.textMuted}
                        style={styles.input}
                      />
                    )}
                  </View>
                </View>

                <View style={styles.modeRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setDateMode('dias')}
                    style={[styles.modePill, dateMode === 'dias' && styles.modePillActive]}
                  >
                    <Text
                      style={[
                        styles.modePillText,
                        dateMode === 'dias' && styles.modePillTextActive
                      ]}
                    >
                      Por días en refri
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setDateMode('fecha')}
                    style={[styles.modePill, dateMode === 'fecha' && styles.modePillActive]}
                  >
                    <Text
                      style={[
                        styles.modePillText,
                        dateMode === 'fecha' && styles.modePillTextActive
                      ]}
                    >
                      Por fecha de compra
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.previewCalc}>
                  <Text style={styles.previewCalcText}>
                    Con energía: <Text style={styles.previewBold}>{previewStats.remainingLabel}</Text>{' '}
                    (caduca aprox. {previewStats.estimatedExpiryDate}). Si inicia un apagón, la guía cambiará automáticamente a horas sin energía.
                  </Text>
                </View>

                <Text style={styles.fieldLabel}>Prioridad de revisión</Text>
                <View style={styles.chipsRow}>
                  {priorityOptions.map(option => (
                    <Pressable
                      key={option}
                      accessibilityRole="button"
                      onPress={() => setPriority(option)}
                      style={[styles.chip, priority === option && styles.chipSelected]}
                    >
                      <Text
                        style={[styles.chipText, priority === option && styles.chipTextSelected]}
                      >
                        {foodPriorityMeta[option].label}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.fieldLabel}>Imagen del alimento (opcional)</Text>
                <View style={styles.photoRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={handlePickImage}
                    style={styles.photoPickerBtn}
                  >
                    <Ionicons name="image-outline" size={18} color={theme.colors.navy} />
                    <Text style={styles.photoPickerText}>
                      {localImageUri ? 'Cambiar foto de galería' : 'Elegir foto de galería'}
                    </Text>
                  </Pressable>
                  {(localImageUri || imageUrl.trim() !== '') && (
                    <Image
                      source={{ uri: localImageUri ?? imageUrl.trim() }}
                      style={styles.photoPreview}
                    />
                  )}
                </View>

                <TextInput
                  value={imageUrl}
                  onChangeText={value => {
                    setImageUrl(value);
                    if (value.trim()) setLocalImageUri(null);
                  }}
                  placeholder="O pega una URL de imagen"
                  placeholderTextColor={theme.colors.textMuted}
                  autoCapitalize="none"
                  style={styles.input}
                />

                <Text style={styles.fieldLabel}>Nota opcional</Text>
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder="Ej. Abierto ayer, revisar olor y temperatura"
                  placeholderTextColor={theme.colors.textMuted}
                  style={styles.input}
                />

                <ActionButton
                  label={uploadingImage ? 'Subiendo foto y guardando...' : 'Guardar alimento'}
                  onPress={() => {
                    void handleSubmit();
                  }}
                  disabled={!name.trim() || uploadingImage}
                  fullWidth
                  style={styles.submitBtn}
                />
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end'
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(5, 13, 27, 0.55)'
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.lg,
    borderTopRightRadius: theme.radius.lg,
    maxHeight: '88%',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.lg
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border
  },
  backIconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerSpacer: {
    width: 36
  },
  sheetTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.section,
    fontWeight: '700'
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center'
  },
  closeText: {
    color: theme.colors.textMuted,
    fontSize: 28,
    lineHeight: 30
  },
  body: {
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.lg
  },
  choiceList: {
    gap: theme.spacing.md
  },
  choiceSubtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body
  },
  choiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: theme.spacing.md
  },
  pressed: {
    opacity: 0.85
  },
  choiceIcon: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center'
  },
  choiceInfo: {
    flex: 1
  },
  choiceTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.body + 1,
    fontWeight: '700'
  },
  choiceDesc: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption + 1,
    lineHeight: 18,
    marginTop: 2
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
  onlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm
  },
  onlineButton: {
    backgroundColor: theme.colors.infoBg,
    borderWidth: 1,
    borderColor: theme.colors.lavenderStrong,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.sm
  },
  onlineButtonText: {
    color: theme.colors.infoText,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  onlineMsg: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    marginTop: theme.spacing.xs
  },
  resultsBlock: {
    marginTop: theme.spacing.md
  },
  resultsLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption - 1,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: theme.spacing.xs
  },
  catalogRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    gap: theme.spacing.sm
  },
  catalogThumb: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.background
  },
  catalogThumbPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.food,
    alignItems: 'center',
    justifyContent: 'center'
  },
  catalogInfo: {
    flex: 1
  },
  catalogName: {
    color: theme.colors.text,
    fontSize: theme.typography.caption + 2,
    fontWeight: '700'
  },
  catalogMeta: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    marginTop: 1
  },
  pickText: {
    color: theme.colors.accentGreen,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  customFallbackBtn: {
    marginTop: theme.spacing.lg
  },
  fieldLabel: {
    color: theme.colors.text,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700',
    marginBottom: theme.spacing.xs,
    marginTop: theme.spacing.sm
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.sm
  },
  halfField: {
    flex: 1
  },
  modeRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm
  },
  modePill: {
    flex: 1,
    paddingVertical: theme.spacing.xs + 3,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
    alignItems: 'center'
  },
  modePillActive: {
    backgroundColor: theme.colors.navySelected,
    borderColor: theme.colors.navySelected
  },
  modePillText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '700'
  },
  modePillTextActive: {
    color: theme.colors.surface
  },
  previewCalc: {
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.infoBg,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.sm + 2
  },
  previewCalcText: {
    color: theme.colors.infoText,
    fontSize: theme.typography.caption + 1
  },
  previewBold: {
    fontWeight: '700'
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm
  },
  chip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background
  },
  chipSelected: {
    backgroundColor: theme.colors.navy,
    borderColor: theme.colors.navy
  },
  chipText: {
    color: theme.colors.text,
    fontSize: theme.typography.caption + 1,
    fontWeight: '600'
  },
  chipTextSelected: {
    color: theme.colors.surface
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm
  },
  photoPickerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs + 2,
    backgroundColor: theme.colors.food,
    borderWidth: 1,
    borderColor: theme.colors.warning,
    borderRadius: theme.radius.sm,
    paddingVertical: theme.spacing.sm + 2,
    paddingHorizontal: theme.spacing.md
  },
  photoPickerText: {
    color: theme.colors.navy,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  photoPreview: {
    width: 46,
    height: 46,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.background
  },
  submitBtn: {
    marginTop: theme.spacing.lg
  }
});
