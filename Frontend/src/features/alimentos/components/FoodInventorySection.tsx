import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { ActionButton } from '../../../components/ActionButton';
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
import { theme } from '../../../theme';
import { FoodItemCard } from './FoodItemCard';

type PriorityFilter = 'todas' | FoodPriority;
type DateInputMode = 'dias' | 'fecha';

const priorityOptions: FoodPriority[] = ['alta', 'media', 'baja'];
const storageOptions: FoodStorage[] = ['Refrigerador', 'Congelador'];

export function FoodInventorySection() {
  const [items, setItems] = useState<HouseholdFoodItem[]>([]);
  const [filter, setFilter] = useState<PriorityFilter>('todas');

  const [searchQuery, setSearchQuery] = useState('');
  const [onlineResults, setOnlineResults] = useState<OpenFoodFactsProduct[]>([]);
  const [searchingOnline, setSearchingOnline] = useState(false);
  const [onlineMessage, setOnlineMessage] = useState('');

  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [priority, setPriority] = useState<FoodPriority>('alta');
  const [storage, setStorage] = useState<FoodStorage>('Refrigerador');
  const [shelfLifeDays, setShelfLifeDays] = useState('7');
  const [dateMode, setDateMode] = useState<DateInputMode>('dias');
  const [daysInStorage, setDaysInStorage] = useState('0');
  const [purchaseDate, setPurchaseDate] = useState(() => formatShortDate(new Date()));
  const [selectedCatalog, setSelectedCatalog] = useState<FoodCatalogItem | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const catalogMatches = normalizedQuery
    ? usdaFoodCatalog.filter(
        entry =>
          entry.name.toLowerCase().includes(normalizedQuery) ||
          entry.category.toLowerCase().includes(normalizedQuery)
      )
    : usdaFoodCatalog.slice(0, 6);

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
    setSearchQuery('');
    setOnlineResults([]);
    setOnlineMessage('');
  };

  const handleSelectOnline = (product: OpenFoodFactsProduct) => {
    setSelectedCatalog(null);
    setName(product.brand ? `${product.name} (${product.brand})` : product.name);
    setImageUrl(product.imageUrl ?? '');
    setSearchQuery('');
    setOnlineResults([]);
    setOnlineMessage('');
  };

  const handleStorageChange = (nextStorage: FoodStorage) => {
    setStorage(nextStorage);
    if (selectedCatalog) {
      setShelfLifeDays(String(getSuggestedShelfLifeDays(selectedCatalog, nextStorage)));
    }
  };

  const handleSearchOnline = async () => {
    if (searchQuery.trim().length < 2) {
      setOnlineMessage('Escribe al menos 2 letras para buscar en Open Food Facts.');
      return;
    }
    setSearchingOnline(true);
    setOnlineMessage('');
    const results = await searchOpenFoodFacts(searchQuery);
    setOnlineResults(results);
    setSearchingOnline(false);
    if (results.length === 0) {
      setOnlineMessage('Sin resultados en línea (o sin conexión a internet). Usa el catálogo local o escribe tu alimento.');
    }
  };

  const handleAddItem = () => {
    const trimmed = name.trim();
    if (!trimmed) return;

    const elapsed = computeElapsedDays();
    const newItem: HouseholdFoodItem = {
      id: `food-${Date.now()}`,
      name: trimmed,
      storage,
      priority,
      note: note.trim(),
      reviewed: false,
      imageUrl: imageUrl.trim() || undefined,
      shelfLifeDays: parsedShelfDays,
      daysInStorage: elapsed,
      purchaseDate: dateMode === 'fecha' ? purchaseDate.trim() : undefined
    };

    setItems(prev => [newItem, ...prev]);
    setName('');
    setNote('');
    setImageUrl('');
    setDaysInStorage('0');
    setSelectedCatalog(null);
  };

  const handleToggleReviewed = (id: string) => {
    setItems(prev =>
      prev.map(item => (item.id === id ? { ...item, reviewed: !item.reviewed } : item))
    );
  };

  const handleRemoveItem = (id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
  };

  const filteredItems =
    filter === 'todas' ? items : items.filter(item => item.priority === filter);

  return (
    <View>
      <View style={styles.formCard}>
        <Text style={styles.formTitle}>Buscar alimento con datos de caducidad</Text>
        <Text style={styles.formSubtitle}>
          Elige del catálogo confiable (USDA FoodKeeper, funciona sin internet) o busca productos con imagen en Open Food Facts.
        </Text>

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
              {searchingOnline ? 'Buscando...' : 'Buscar en línea (Open Food Facts)'}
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
                  <View style={styles.catalogThumbPlaceholder} />
                )}
                <View style={styles.catalogInfo}>
                  <Text style={styles.catalogName}>{product.name}</Text>
                  <Text style={styles.catalogMeta}>{product.brand}</Text>
                </View>
                <Text style={styles.pickText}>Usar</Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={styles.resultsBlock}>
          <Text style={styles.resultsLabel}>
            {normalizedQuery ? 'COINCIDENCIAS (USDA)' : 'ALIMENTOS COMUNES (USDA)'}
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

        <View style={styles.divider} />

        <Text style={styles.formTitle}>Registrar alimento del hogar</Text>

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
            <Text style={styles.fieldLabel}>Durabilidad guía (días)</Text>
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
              {dateMode === 'dias' ? 'Días en refri' : 'Fecha compra'}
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
            <Text style={[styles.modePillText, dateMode === 'dias' && styles.modePillTextActive]}>
              Por días en refri
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setDateMode('fecha')}
            style={[styles.modePill, dateMode === 'fecha' && styles.modePillActive]}
          >
            <Text style={[styles.modePillText, dateMode === 'fecha' && styles.modePillTextActive]}>
              Por fecha de compra
            </Text>
          </Pressable>
        </View>

        <View style={styles.previewCalc}>
          <Text style={styles.previewCalcText}>
            Estimación guía: <Text style={styles.previewBold}>{previewStats.remainingLabel}</Text>{' '}
            (caduca aprox. {previewStats.estimatedExpiryDate})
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
              <Text style={[styles.chipText, priority === option && styles.chipTextSelected]}>
                {foodPriorityMeta[option].label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.fieldLabel}>URL de imagen (opcional)</Text>
        <TextInput
          value={imageUrl}
          onChangeText={setImageUrl}
          placeholder="Se llena automático al elegir del catálogo o pega una URL"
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
          label="Agregar a mis alimentos"
          onPress={handleAddItem}
          disabled={!name.trim()}
          fullWidth
          style={styles.submitButton}
        />
      </View>

      <Text style={styles.listHeading}>Alimentos registrados ({filteredItems.length})</Text>
      <View style={styles.filterRow}>
        {(['todas', 'alta', 'media', 'baja'] as const).map(option => (
          <Pressable
            key={option}
            accessibilityRole="button"
            onPress={() => setFilter(option)}
            style={[styles.filterPill, filter === option && styles.filterPillActive]}
          >
            <Text style={[styles.filterText, filter === option && styles.filterTextActive]}>
              {option === 'todas' ? 'Todas' : foodPriorityMeta[option].label}
            </Text>
          </Pressable>
        ))}
      </View>

      {filteredItems.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            {items.length === 0
              ? 'Aún no has registrado alimentos. Elige uno del buscador o agrégalo arriba para ver su barra de durabilidad.'
              : 'No hay alimentos registrados en esta prioridad.'}
          </Text>
        </View>
      ) : (
        filteredItems.map(item => (
          <FoodItemCard
            key={item.id}
            item={item}
            onToggleReviewed={handleToggleReviewed}
            onRemove={handleRemoveItem}
          />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  formCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg
  },
  formTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.section,
    fontWeight: '700'
  },
  formSubtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption + 1,
    lineHeight: 18,
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.sm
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
    width: 38,
    height: 38,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.background
  },
  catalogThumbPlaceholder: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.food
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
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: theme.spacing.lg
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
  submitButton: {
    marginTop: theme.spacing.md
  },
  listHeading: {
    color: theme.colors.text,
    fontSize: theme.typography.section,
    fontWeight: '700',
    marginBottom: theme.spacing.sm
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md
  },
  filterPill: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface
  },
  filterPillActive: {
    backgroundColor: theme.colors.navySelected,
    borderColor: theme.colors.navySelected
  },
  filterText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  filterTextActive: {
    color: theme.colors.surface
  },
  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center'
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    textAlign: 'center',
    lineHeight: 21
  }
});
