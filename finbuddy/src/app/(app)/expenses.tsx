import { ActivityIndicator, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';

import { ExpenseRow, MonthlyExpenseRow } from '@/components/expense-row';
import { ExpenseTabScreen, expenseTabContent } from '@/components/expense-tab-screen';
import { formatBudgetMonth, formatMoney, getExpenseSections } from '@/finance/expenses';
import { useFinance } from '@/finance/finance-provider';
import { useFinanceActions } from '@/finance/finance-session';
import { useExpenseHistory } from '@/finance/use-expense-history';
import { useBrandPalette } from '@/hooks/use-brand-palette';

export default function ExpensesScreen() {
  const { expenseRevision } = useFinanceActions();
  return <ExpenseHistory key={expenseRevision} />;
}

function ExpenseHistory() {
  const colors = useBrandPalette();
  const { user, budget, summary, monthlySpending } = useFinance();
  const { expenses, status, hasMore, loadNext } = useExpenseHistory(user.id);
  const sections = getExpenseSections(expenses, monthlySpending, hasMore);

  return (
    <ExpenseTabScreen>
      <SectionList
        contentContainerStyle={[expenseTabContent, styles.content]}
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <Text accessibilityRole="header" style={[styles.month, { color: colors.ink }]}>
            {formatBudgetMonth(section.month)}
          </Text>
        )}
        renderItem={({ item }) => item.type === 'monthly'
          ? <MonthlyExpenseRow amountMinor={item.amountMinor} currency={budget.currency} />
          : <ExpenseRow expense={item.expense} />
        }
        onEndReached={status === 'ready' && hasMore ? loadNext : undefined}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.ink }]}>Expenses</Text>
            <View style={[styles.total, { backgroundColor: colors.softGreen }]}>
              <Text style={[styles.period, { color: colors.secondary }]}>{formatBudgetMonth(budget.month)}</Text>
              <Text style={[styles.amount, { color: colors.ink }]}>{formatMoney(summary.spentMinor, budget.currency)} spent</Text>
            </View>
          </View>
        }
        ListEmptyComponent={status === 'ready' ? <Text style={{ color: colors.secondary }}>No expenses yet.</Text> : undefined}
        ListFooterComponent={
          status === 'loading' ? (
            <ActivityIndicator accessibilityLabel="Loading expenses" color={colors.accent} style={styles.footer} />
          ) : status === 'error' ? (
            <View style={styles.footer}>
              <Text accessibilityRole="alert" style={{ color: colors.error }}>Couldn’t load expenses.</Text>
              <Pressable accessibilityRole="button" onPress={loadNext} style={styles.retry}>
                <Text style={{ color: colors.accent }}>Try again</Text>
              </Pressable>
            </View>
          ) : undefined
        }
      />
    </ExpenseTabScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 8 },
  header: { gap: 14, marginBottom: 8 },
  title: { fontSize: 34, fontWeight: '800', letterSpacing: -1 },
  total: { padding: 16, borderRadius: 18, gap: 2 },
  period: { fontSize: 13, fontWeight: '600' },
  amount: { fontSize: 22, fontWeight: '800' },
  month: { fontSize: 18, fontWeight: '700', marginTop: 8 },
  footer: { paddingVertical: 12, alignItems: 'center' },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
});
