import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { formatBudgetMonth, formatMoney, type ExpenseCategories, type getBudgetSummary, type MonthlyBudget } from '@/finance/expenses';

const chartColors = {
  background: '#18372A', ink: '#F0F8EC', secondary: '#BBD1C0', remaining: '#426B57', red: '#D6444A',
};

type Summary = ReturnType<typeof getBudgetSummary>;

export function BudgetCard({ budget, summary, categories }: {
  budget: MonthlyBudget; summary: Summary; categories: ExpenseCategories;
}) {
  const { width, fontScale } = useWindowDimensions();
  const stackChart = width < 340 || fontScale > 1.35;
  const size = stackChart ? 138 : Math.min(140, Math.round((width - 80) * 0.41));
  const rows = summary.categories.map<{ label: string; color: string; amountMinor: number | null }>(({ id, amountMinor }) => ({
    label: categories[id].label,
    color: categories[id].color,
    amountMinor,
  }));
  rows.push({ label: 'Remaining', color: summary.exhausted ? '#FFABAA' : '#769C84', amountMinor: summary.remainingMinor });

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.caption}>Expected expenses</Text>
        <Text style={styles.caption}>{formatBudgetMonth(budget.month)}</Text>
      </View>
      <Text style={styles.expected}>{budget.expectedMinor === null ? 'No forecast yet' : formatMoney(budget.expectedMinor, budget.currency)}</Text>
      <Text style={styles.spent}>{formatMoney(summary.spentMinor, budget.currency)} spent</Text>

      <View style={[styles.breakdown, stackChart && styles.stacked]}>
        <View style={stackChart && styles.chartCentered}>
          <BudgetPie expectedMinor={budget.expectedMinor} summary={summary} categories={categories} size={size} />
        </View>
        <View style={styles.legend}>
          {rows.map(({ label, color, amountMinor }) => (
            <View key={label} style={[styles.legendRow, label === 'Remaining' && styles.remainingRow]}>
              <View style={[styles.dot, { backgroundColor: color }]} />
              <Text style={styles.legendLabel}>{label}</Text>
              <Text style={[styles.legendAmount, amountMinor !== null && amountMinor < 0 && styles.negative]}>
                {amountMinor === null ? '—' : formatMoney(amountMinor, budget.currency)}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

function BudgetPie({ expectedMinor, summary, categories, size }: {
  expectedMinor: number | null; summary: Summary; categories: ExpenseCategories; size: number;
}) {
  const slices: { color: string; start: number; sweep: number }[] = [];
  let start = 0;
  if (!summary.exhausted && expectedMinor !== null && expectedMinor > 0) {
    for (const { id, amountMinor } of summary.categories) {
      let sweep = (amountMinor / expectedMinor) * 360;
      while (sweep > 0) {
        const part = Math.min(sweep, 180);
        slices.push({ color: categories[id].color, start, sweep: part });
        start += part;
        sweep -= part;
      }
    }
  }

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size, height: size, borderRadius: size / 2, overflow: 'hidden',
        backgroundColor: summary.exhausted ? chartColors.red : chartColors.remaining,
      }}>
      {slices.map((slice) => <PieSlice key={slice.start} {...slice} size={size} />)}
    </View>
  );
}

// Rotating a half-circle under a second half-circle mask produces a sector up to 180°.
function PieSlice({ size, color, start, sweep }: { size: number; color: string; start: number; sweep: number }) {
  const radius = size / 2;
  return (
    <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${start}deg` }] }]}>
      <View style={[styles.half, { left: radius, width: radius }]}>
        <View style={{ position: 'absolute', left: -radius, width: size, height: size, transform: [{ rotate: `${sweep - 180}deg` }] }}>
          <View style={[styles.half, { left: radius, width: radius, backgroundColor: color }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: chartColors.background, borderRadius: 28, padding: 18 },
  cardHeader: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6 },
  caption: { color: chartColors.secondary, fontSize: 13, fontWeight: '600' },
  expected: { color: chartColors.ink, fontSize: 34, fontWeight: '800', letterSpacing: -1.2, marginTop: 7 },
  spent: { color: '#C4EF9F', fontSize: 14, fontWeight: '600', marginTop: 2 },
  breakdown: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 20 },
  stacked: { flexDirection: 'column', alignItems: 'stretch' },
  chartCentered: { alignSelf: 'center' },
  legend: { flex: 1, gap: 7 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  remainingRow: { paddingTop: 7, marginTop: 1, borderTopWidth: 1, borderTopColor: '#426B57' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { flex: 1, color: chartColors.secondary, fontSize: 12 },
  legendAmount: { color: chartColors.ink, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  negative: { color: '#FFABAA' },
  half: { position: 'absolute', top: 0, bottom: 0, overflow: 'hidden' },
});
