import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  foodGuideSections,
  foodSafetyDisclaimer,
  type FoodGuideSection
} from '../../../mocks/alimentos';
import { theme } from '../../../theme';

export function FoodGuideList() {
  const [openId, setOpenId] = useState<string>(foodGuideSections[0]?.id ?? '');

  const toggleSection = (section: FoodGuideSection) => {
    setOpenId(prev => (prev === section.id ? '' : section.id));
  };

  return (
    <View>
      <View style={styles.disclaimer}>
        <Text style={styles.disclaimerTitle}>Aviso importante</Text>
        <Text style={styles.disclaimerText}>{foodSafetyDisclaimer}</Text>
      </View>

      {foodGuideSections.map(section => {
        const isOpen = openId === section.id;
        return (
          <View key={section.id} style={styles.card}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              onPress={() => toggleSection(section)}
              style={styles.cardHeader}
            >
              <View style={styles.stepCircle}>
                <Text style={styles.stepText}>{section.step}</Text>
              </View>
              <View style={styles.headerText}>
                <Text style={styles.title}>{section.title}</Text>
                <Text style={styles.summary}>{section.summary}</Text>
              </View>
              <Text style={styles.chevron}>{isOpen ? '▲' : '▼'}</Text>
            </Pressable>

            {isOpen && (
              <View style={styles.body}>
                {section.points.map(point => (
                  <View key={point} style={styles.bulletRow}>
                    <Text style={styles.bullet}>•</Text>
                    <Text style={styles.pointText}>{point}</Text>
                  </View>
                ))}
                <Text style={styles.source}>{section.source}</Text>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  disclaimer: {
    backgroundColor: theme.colors.infoBg,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.lavenderStrong,
    marginBottom: theme.spacing.md
  },
  disclaimerTitle: {
    color: theme.colors.infoText,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700',
    marginBottom: theme.spacing.xs
  },
  disclaimerText: {
    color: theme.colors.text,
    fontSize: theme.typography.caption + 1,
    lineHeight: 19
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
    overflow: 'hidden'
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: theme.spacing.md
  },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.food,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
    marginTop: 2
  },
  stepText: {
    color: theme.colors.navy,
    fontSize: theme.typography.caption + 1,
    fontWeight: '700'
  },
  headerText: {
    flex: 1
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.body + 1,
    fontWeight: '700'
  },
  summary: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption + 1,
    lineHeight: 18,
    marginTop: theme.spacing.xs
  },
  chevron: {
    color: theme.colors.textMuted,
    fontSize: 12,
    marginLeft: theme.spacing.sm,
    marginTop: 4
  },
  body: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.md
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.sm
  },
  bullet: {
    color: theme.colors.navySelected,
    fontSize: theme.typography.body,
    fontWeight: '700',
    marginRight: theme.spacing.sm
  },
  pointText: {
    flex: 1,
    color: theme.colors.text,
    fontSize: theme.typography.body,
    lineHeight: 21
  },
  source: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '600',
    marginTop: theme.spacing.xs
  }
});
