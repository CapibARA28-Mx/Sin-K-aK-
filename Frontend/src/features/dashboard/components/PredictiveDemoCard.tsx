import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { predictCurrentRisk } from '../../../services/predictive';
import type { CurrentPrediction } from '../../../services/predictive';
import { theme } from '../../../theme';

export function PredictiveDemoCard() {
  const [prediction, setPrediction] = useState<CurrentPrediction | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [place, setPlace] = useState('tu ubicación');

  useEffect(() => {
    let active = true;
    async function load() {
      setBusy(true);
      setError('');
      setPrediction(null);
      setPlace('tu ubicación');
      try {
        const enabled = await Location.hasServicesEnabledAsync();
        if (!enabled) throw new Error('Activa la ubicación del teléfono para consultar el clima de tu zona.');
        const permission = await Location.requestForegroundPermissionsAsync();
        if (permission.status !== 'granted') throw new Error('Permite el acceso a la ubicación mientras usas la app para ver la estimación.');
        const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const result = await predictCurrentRisk(position.coords.latitude, position.coords.longitude);
        if (active) setPrediction(result);
        try {
          const [address] = await Location.reverseGeocodeAsync(position.coords);
          const name = [address?.city ?? address?.subregion, address?.region].filter(Boolean).join(', ');
          if (active && name) setPlace(name);
        } catch {
          // The weather result remains usable if the device cannot name the place.
        }
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'No se pudo consultar la estimación.');
      } finally {
        if (active) setBusy(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [attempt]);

  return <View style={styles.card}>
    <Text style={styles.eyebrow}>RIESGO ESTIMADO · PRÓXIMAS 24 H</Text>
    <Text style={styles.title}>Condiciones de {place}</Text>
    {busy && <View style={styles.loading}><ActivityIndicator color={theme.colors.navySelected} /><Text style={styles.muted}>Consultando ubicación y clima...</Text></View>}
    {error ? <View><Text style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={() => setAttempt(value => value + 1)}><Text style={styles.retry}>Reintentar</Text></Pressable></View> : null}
    {prediction && <View style={styles.result}>
      <View style={styles.riskRow}>
        <Text style={styles.percent}>{prediction.risk_percent}%</Text>
        <View style={styles.riskCopy}>
          <Text style={styles.resultLabel}>Estimación preliminar</Text>
          <Text style={styles.level}>Nivel {prediction.level}</Text>
        </View>
      </View>
      <Text style={styles.conditions}>{prediction.conditions.rain_mm} mm de lluvia · viento hasta {prediction.conditions.wind_kmh} km/h · temporada de {prediction.season}</Text>
      <Text style={styles.source}>Clima: Open-Meteo · modelo inicial: Centro, Tabasco</Text>
    </View>}
    <Text style={styles.notice}>Referencia orientativa basada en el clima. Aún no está validada con registros reales de cortes ni es una alerta de CFE.</Text>
  </View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: theme.radius.md, padding: theme.spacing.md, marginBottom: theme.spacing.lg },
  eyebrow: { color: theme.colors.navySelected, fontSize: theme.typography.caption, fontWeight: '700', letterSpacing: 0.8 },
  title: { color: theme.colors.text, fontSize: theme.typography.section, fontWeight: '700', marginTop: theme.spacing.xs },
  loading: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginTop: theme.spacing.md },
  muted: { color: theme.colors.textMuted, fontSize: theme.typography.body },
  result: { backgroundColor: theme.colors.infoBg, borderRadius: theme.radius.sm, padding: theme.spacing.md, marginTop: theme.spacing.md },
  riskRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  riskCopy: { flex: 1 },
  resultLabel: { color: theme.colors.text, fontSize: theme.typography.body, fontWeight: '700' },
  percent: { color: theme.colors.navySelected, fontSize: 34, fontWeight: '800' },
  level: { color: theme.colors.text, fontSize: theme.typography.body },
  conditions: { color: theme.colors.text, fontSize: theme.typography.caption, marginTop: theme.spacing.sm },
  source: { color: theme.colors.textMuted, fontSize: theme.typography.caption, marginTop: theme.spacing.sm },
  notice: { color: theme.colors.textMuted, fontSize: theme.typography.caption, lineHeight: 18, marginTop: theme.spacing.md },
  error: { color: theme.colors.priorityHigh, marginTop: theme.spacing.md },
  retry: { color: theme.colors.navySelected, fontWeight: '700', marginTop: theme.spacing.sm }
});
