import { FontAwesomeFreeSolid } from '@react-native-vector-icons/fontawesome-free-solid';
import { useRouter } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatExpenseDate, formatMoney, type StoredExpense } from '@/finance/expenses';
import { useFinance } from '@/finance/finance-provider';
import { useBrandPalette } from '@/hooks/use-brand-palette';

export function ExpenseRow({ expense }: { expense: StoredExpense }) {
  const router = useRouter();
  const { categories } = useFinance();
  const category = categories[expense.category];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Opens expense details for editing or deletion"
      onPress={() => router.push({ pathname: '/add-expense', params: { expenseId: expense.id } })}
    >
      <ExpenseLine
        icon={category.icon}
        iconColor={category.ink}
        iconBackground={category.color}
        title={expense.title}
        detail={`${category.label} · ${formatExpenseDate(expense.occurredOn)}`}
        amount={formatMoney(expense.amountMinor, expense.currency)}
      />
    </Pressable>
  );
}

export function MonthlyExpenseRow({ amountMinor, currency }: { amountMinor: number; currency: string }) {
  const colors = useBrandPalette();
  return (
    <ExpenseLine
      icon="calendar-days"
      iconColor={colors.accent}
      iconBackground={colors.softGreen}
      title="Monthly expense"
      detail="Onboarding estimate"
      amount={formatMoney(amountMinor, currency)}
    />
  );
}

function ExpenseLine({ icon, iconColor, iconBackground, title, detail, amount }: {
  icon: ComponentProps<typeof FontAwesomeFreeSolid>['name'];
  iconColor: string;
  iconBackground: string;
  title: string;
  detail: string;
  amount: string;
}) {
  const colors = useBrandPalette();
  return (
    <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.icon, { backgroundColor: iconBackground }]}>
        <FontAwesomeFreeSolid name={icon} size={16} color={iconColor} accessible={false} />
      </View>
      <View style={styles.details}>
        <Text style={[styles.title, { color: colors.ink }]}>{title}</Text>
        <Text style={[styles.meta, { color: colors.secondary }]}>{detail}</Text>
      </View>
      <Text style={[styles.amount, { color: colors.ink }]}>{amount}</Text>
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
