import { FontAwesomeFreeSolid } from '@react-native-vector-icons/fontawesome-free-solid';
import { StyleSheet, Text, View } from 'react-native';

import { formatExpenseDate, formatMoney, type Expense } from '@/finance/expenses';
import { useFinance } from '@/finance/finance-provider';
import { useBrandPalette } from '@/hooks/use-brand-palette';

export function ExpenseRow({ expense }: { expense: Expense }) {
  const colors = useBrandPalette();
  const { categories } = useFinance();
  const category = categories[expense.category];

  return (
    <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.icon, { backgroundColor: category.color }]}>
        <FontAwesomeFreeSolid name={category.icon} size={16} color={category.ink} accessible={false} />
      </View>
      <View style={styles.details}>
        <Text style={[styles.title, { color: colors.ink }]}>{expense.title}</Text>
        <Text style={[styles.meta, { color: colors.secondary }]}>
          {category.label} · {formatExpenseDate(expense.occurredOn)}
        </Text>
      </View>
      <Text style={[styles.amount, { color: colors.ink }]}>{formatMoney(expense.amountMinor)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderRadius: 18, borderWidth: 1, padding: 12,
  },
  icon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  details: { flex: 1, gap: 3 },
  title: { fontSize: 15, fontWeight: '700' },
  meta: { fontSize: 12 },
  amount: { fontSize: 15, fontWeight: '700', flexShrink: 1, textAlign: 'right', fontVariant: ['tabular-nums'] },
});
