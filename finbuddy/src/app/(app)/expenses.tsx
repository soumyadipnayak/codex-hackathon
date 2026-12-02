import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExpenseRow } from '@/components/expense-row';
import { formatBudgetMonth, formatMoney, getBudgetSummary, getCurrentBudget } from '@/finance/expenses';
import { useFinance } from '@/finance/finance-provider';
import { useBrandPalette } from '@/hooks/use-brand-palette';
import { useLocalClock } from '@/hooks/use-local-clock';

export default function ExpensesScreen() {
  const colors = useBrandPalette();
  const now = useLocalClock();
  const { user, expenses } = useFinance();
  const budget = getCurrentBudget(now, user);
  const { spentMinor } = getBudgetSummary(budget, expenses);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.screen, { backgroundColor: colors.background }]}>
      <FlatList
        contentContainerStyle={styles.content}
        data={expenses}
        keyExtractor={(expense) => expense.id}
        renderItem={({ item }) => <ExpenseRow expense={item} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.ink }]}>Expenses</Text>
            <View style={[styles.total, { backgroundColor: colors.softGreen }]}>
              <Text style={[styles.period, { color: colors.secondary }]}>{formatBudgetMonth(budget.month)}</Text>
              <Text style={[styles.amount, { color: colors.ink }]}>{formatMoney(spentMinor)} spent</Text>
            </View>
          </View>
        }
        ListEmptyComponent={<Text style={{ color: colors.secondary }}>No expenses yet.</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    width: '100%', maxWidth: 620, alignSelf: 'center',
    paddingHorizontal: 20, paddingTop: 14, paddingBottom: 20, gap: 8,
  },
  header: { gap: 14, marginBottom: 8 },
  title: { fontSize: 34, fontWeight: '800', letterSpacing: -1 },
  total: { padding: 16, borderRadius: 18, gap: 2 },
  period: { fontSize: 13, fontWeight: '600' },
  amount: { fontSize: 22, fontWeight: '800' },
});
