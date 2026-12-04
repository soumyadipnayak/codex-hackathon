import { useRef, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSignOut } from '@/auth/use-sign-out';
import { formatBudgetMonth, parseMoneyInput } from '@/finance/expenses';
import { financeErrorMessage, useFinanceActions } from '@/finance/finance-session';
import {
  onboardingCurrency, previousSpendingMonths,
} from '@/finance/onboarding';
import { useBrandPalette } from '@/hooks/use-brand-palette';

import { SignOutButton } from './sign-out-button';

export function OnboardingScreen() {
  const colors = useBrandPalette();
  const { submitOnboarding } = useFinanceActions();
  const signOut = useSignOut();
  const [months] = useState(() => previousSpendingMonths(new Date()));
  const [timeZone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [income, setIncome] = useState('');
  const [spending, setSpending] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const saving = useRef(false);

  async function save() {
    if (saving.current) return;
    const monthlyIncomeMinor = parseMoneyInput(income, onboardingCurrency);
    if (monthlyIncomeMinor === null) {
      setError('Enter a valid monthly income. Enter 0 if you have no income.');
      return;
    }
    const monthlySpending = months.map((month) => ({
      month,
      amountMinor: parseMoneyInput(spending[month] ?? '', onboardingCurrency),
    }));
    if (monthlySpending.some(({ month, amountMinor }) => spending[month]?.trim() && amountMinor === null)) {
      setError('Enter a valid amount for each filled month, with up to two decimal places.');
      return;
    }
    if (monthlySpending.filter(({ amountMinor }) => amountMinor !== null).length < 4) {
      setError('Enter spending for at least four months.');
      return;
    }

    saving.current = true;
    setPending(true);
    setError(undefined);
    try {
      await submitOnboarding({ monthlyIncomeMinor, monthlySpending, currency: onboardingCurrency, timeZone });
    } catch (cause) {
      setError(financeErrorMessage(cause, 'FinBuddy couldn’t finish setup. Try again with the same amounts.'));
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  function renderAmount(label: string, value: string, onChangeText: (text: string) => void) {
    return (
      <View style={[styles.field, { borderColor: colors.border, backgroundColor: colors.surface }]} key={label}>
        <Text style={[styles.label, { color: colors.ink }]}>{label}</Text>
        <TextInput
          accessibilityLabel={label}
          editable={!pending && !signOut.pending}
          keyboardType="decimal-pad"
          maxLength={19}
          onChangeText={onChangeText}
          placeholder="₹0"
          placeholderTextColor={colors.secondary}
          style={[styles.input, { color: colors.ink, borderColor: colors.border }]}
          value={value}
        />
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.ink }]}>Set up FinBuddy</Text>
          {renderAmount('Monthly income (₹)', income, setIncome)}
          <View style={styles.section}>
            <Text accessibilityRole="header" style={[styles.heading, { color: colors.ink }]}>Approximate monthly spending</Text>
            <Text style={[styles.help, { color: colors.secondary }]}>
              Enter your total spending in rupees for each month. You can leave up to two blank. Enter 0 for a month with no spending.
            </Text>
            {months.map((month) => renderAmount(formatBudgetMonth(month.slice(0, 7)), spending[month] ?? '', (value) => {
              setSpending((previous) => ({ ...previous, [month]: value }));
            }))}
          </View>
          {(error || signOut.error) && (
            <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: colors.error }}>
              {error || signOut.error}
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy: pending, disabled: pending || signOut.pending }}
            disabled={pending || signOut.pending}
            onPress={save}
            style={({ pressed }) => [styles.button, { backgroundColor: colors.button, opacity: pressed ? 0.8 : 1 }]}
          >
            {pending && <ActivityIndicator color={colors.buttonText} />}
            <Text style={[styles.label, { color: colors.buttonText }]}>{pending ? 'Saving your setup…' : 'Finish setup'}</Text>
          </Pressable>
          <SignOutButton {...signOut} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 540, alignSelf: 'center', padding: 20, gap: 16 },
  title: { fontSize: 34, fontWeight: '800', letterSpacing: -1 },
  heading: { fontSize: 20, fontWeight: '700' },
  help: { fontSize: 14, lineHeight: 20 },
  section: { gap: 8 },
  field: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderRadius: 14, borderWidth: 1, gap: 12, paddingHorizontal: 12, paddingVertical: 6,
  },
  label: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  input: { minHeight: 44, width: 120, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, textAlign: 'right' },
  button: { minHeight: 52, padding: 12, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
});
