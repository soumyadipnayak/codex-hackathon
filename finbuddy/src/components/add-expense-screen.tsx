import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { FontAwesomeFreeSolid } from '@react-native-vector-icons/fontawesome-free-solid';
import { useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FinanceApiError } from '@/api/finance';
import { createExpenseId, loadStoredExpense } from '@/finance/database';
import {
  categoryIds, expenseAmountInput, expenseCategories, formatExpenseDate, getLocalDate, parseMoneyInput,
  type Expense, type ExpenseCategory, type StoredExpense,
} from '@/finance/expenses';
import { financeErrorMessage, useFinanceActions } from '@/finance/finance-session';
import { useBrandPalette } from '@/hooks/use-brand-palette';

export function AddExpenseScreen() {
  const { expenseId } = useLocalSearchParams<{ expenseId?: string }>();
  return expenseId
    ? <EditExpenseLoader key={expenseId} expenseId={expenseId} />
    : <ExpenseForm />;
}

function EditExpenseLoader({ expenseId }: { expenseId: string }) {
  const colors = useBrandPalette();
  const close = useCloseExpense();
  const { accountId } = useFinanceActions();
  const [expense, setExpense] = useState<StoredExpense | null | undefined>();
  useEffect(() => {
    let current = true;
    void loadStoredExpense(accountId, expenseId).then(
      (value) => { if (current) setExpense(value); },
      () => { if (current) setExpense(null); },
    );
    return () => { current = false; };
  }, [accountId, expenseId]);

  if (expense) return <ExpenseForm original={expense} />;
  return (
    <SafeAreaView style={[styles.screen, styles.status, { backgroundColor: colors.background }]}>
      {expense === undefined ? <ActivityIndicator color={colors.accent} accessibilityLabel="Loading expense" /> : (
        <>
          <Text accessibilityRole="alert" style={{ color: colors.ink }}>This expense is unavailable.</Text>
          <Pressable accessibilityRole="button" onPress={close} style={styles.closeStatus}>
            <Text style={{ color: colors.accent }}>Close</Text>
          </Pressable>
        </>
      )}
    </SafeAreaView>
  );
}

function useCloseExpense() {
  const router = useRouter();
  return () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(app)');
  };
}

function ExpenseForm({ original }: { original?: StoredExpense }) {
  const colors = useBrandPalette();
  const close = useCloseExpense();
  const { currency: accountCurrency, submitExpense, editExpense, removeExpense } = useFinanceActions();
  const currency = original?.currency ?? accountCurrency;
  const [category, setCategory] = useState<ExpenseCategory | undefined>(original?.category);
  const [title, setTitle] = useState(original?.title ?? '');
  const [amount, setAmount] = useState(() => original ? expenseAmountInput(original.amountMinor, original.currency) : '');
  const [date, setDate] = useState(() => original ? new Date(`${original.occurredOn}T12:00:00`) : new Date());
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [operation, setOperation] = useState<'save' | 'delete'>();
  const [submitted, setSubmitted] = useState<Expense>();
  const [error, setError] = useState<string>();
  const saving = useRef(false);
  const pending = operation !== undefined;
  const allowClose = usePreventRemove(pending);
  const editable = !pending && !submitted;

  async function save() {
    if (saving.current || !currency) return;
    let expense = submitted;
    const amountMinor = parseMoneyInput(amount, currency);
    if (!expense) {
      if (!category) return setError('Select a category.');
      if (!title.trim()) return setError('Enter a description.');
      if (amountMinor === null || amountMinor <= 0) return setError('Enter a valid amount greater than zero.');
    }

    saving.current = true;
    setOperation('save');
    setError(undefined);
    try {
      if (!expense && category && amountMinor !== null) {
        expense = {
          id: original?.id ?? await createExpenseId(), category, title: title.trim(),
          amountMinor, occurredOn: getLocalDate(date), currency,
        };
        setSubmitted(expense);
      }
      if (!expense) return;
      if (original) await editExpense(original, expense);
      else await submitExpense(expense);
      allowClose();
      close();
    } catch (cause) {
      if (original && cause instanceof FinanceApiError && [404, 409].includes(cause.status)) {
        setError('This expense changed elsewhere. Log out and sign in again to refresh your expenses.');
      } else {
        setError(financeErrorMessage(cause, 'Couldn’t confirm the save. Try again to finish saving this expense.'));
      }
    } finally {
      saving.current = false;
      setOperation(undefined);
    }
  }

  async function remove() {
    if (!original || saving.current) return;
    saving.current = true;
    setOperation('delete');
    setError(undefined);
    try {
      await removeExpense(original);
      allowClose();
      close();
    } catch (cause) {
      setError(financeErrorMessage(cause, 'Couldn’t confirm deletion. Try deleting this expense again.'));
    } finally {
      saving.current = false;
      setOperation(undefined);
    }
  }

  function confirmDelete() {
    Alert.alert('Delete expense?', 'This expense will be removed from your history and spending totals.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { void remove(); } },
    ]);
  }

  function field(label: string, props: TextInputProps) {
    return (
      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.ink }]}>{label}</Text>
        <TextInput
          {...props}
          accessibilityLabel={label}
          editable={editable}
          placeholderTextColor={colors.secondary}
          style={[styles.input, { color: colors.ink, backgroundColor: colors.surface, borderColor: colors.border }]}
        />
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.ink }]}>
              {original ? 'Edit expense' : 'Add expense'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={original ? 'Close edit expense' : 'Close add expense'}
              accessibilityState={{ disabled: pending }}
              disabled={pending}
              onPress={close}
              style={[styles.close, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <FontAwesomeFreeSolid name="xmark" size={18} color={colors.ink} accessible={false} />
            </Pressable>
          </View>

          {!original && <View accessible accessibilityLabel="Upload receipt, coming soon" accessibilityState={{ disabled: true }}
            style={[styles.upload, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <FontAwesomeFreeSolid name="file-arrow-up" size={20} color={colors.secondary} accessible={false} />
            <Text style={[styles.label, { color: colors.secondary }]}>Upload receipt · Coming soon</Text>
          </View>}

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.ink }]}>Category</Text>
            <View style={styles.categories}>
              {categoryIds.map((id) => {
                const selected = id === category;
                return (
                  <Pressable key={id} accessibilityRole="radio"
                    accessibilityState={{ checked: selected, disabled: !editable }}
                    disabled={!editable} onPress={() => setCategory(id)}
                    style={[styles.category, {
                      backgroundColor: selected ? colors.softGreen : colors.surface,
                      borderColor: selected ? colors.accent : colors.border,
                    }]}>
                    <FontAwesomeFreeSolid name={expenseCategories[id].icon} size={15} color={colors.accent} accessible={false} />
                    <Text style={[styles.label, { color: colors.ink }]}>{expenseCategories[id].label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {field('Description', { value: title, onChangeText: setTitle, placeholder: 'What was it for?', maxLength: 200 })}
          {field(`Amount (${currency ?? ''})`, {
            value: amount, onChangeText: setAmount, placeholder: '0', keyboardType: 'decimal-pad', maxLength: 20,
          })}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.ink }]}>Date</Text>
            {Platform.OS === 'android' ? (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Expense date, ${formatExpenseDate(getLocalDate(date))}`}
                  accessibilityState={{ disabled: !editable }}
                  disabled={!editable}
                  onPress={() => setDatePickerOpen(true)}
                  style={[styles.input, styles.dateButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <Text style={{ color: colors.ink }}>{formatExpenseDate(getLocalDate(date))}</Text>
                  <FontAwesomeFreeSolid name="calendar-days" size={17} color={colors.accent} accessible={false} />
                </Pressable>
                {datePickerOpen && (
                  <DateTimePicker
                    mode="date"
                    presentation="dialog"
                    value={date}
                    accentColor={colors.accent}
                    onDismiss={() => setDatePickerOpen(false)}
                    onValueChange={(_, selectedDate) => {
                      setDate(selectedDate);
                      setDatePickerOpen(false);
                    }}
                  />
                )}
              </>
            ) : (
              <DateTimePicker
                mode="date"
                display="compact"
                disabled={!editable}
                value={date}
                accentColor={colors.accent}
                onValueChange={(_, selectedDate) => setDate(selectedDate)}
              />
            )}
          </View>

          {error && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: colors.error }}>
            {error}
          </Text>}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: pending, busy: pending }}
            disabled={pending}
            onPress={save}
            style={[styles.save, { backgroundColor: colors.button }]}
          >
            {operation === 'save' && <ActivityIndicator color={colors.buttonText} />}
            <Text style={[styles.label, { color: colors.buttonText }]}>
              {operation === 'save' ? 'Saving expense…' : submitted ? 'Retry save' : original ? 'Save changes' : 'Save expense'}
            </Text>
          </Pressable>
          {original && (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: pending, busy: operation === 'delete' }}
              disabled={pending}
              onPress={confirmDelete}
              style={[styles.save, { backgroundColor: colors.errorBackground }]}
            >
              {operation === 'delete' && <ActivityIndicator color={colors.error} />}
              <Text style={[styles.label, { color: colors.error }]}>
                {operation === 'delete' ? 'Deleting expense…' : 'Delete expense'}
              </Text>
            </Pressable>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  status: { justifyContent: 'center', alignItems: 'center', gap: 12 },
  closeStatus: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  content: { width: '100%', maxWidth: 540, alignSelf: 'center', padding: 20, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -1, flexShrink: 1 },
  close: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  upload: { minHeight: 62, borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, padding: 12,
    flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center' },
  field: { gap: 8 },
  label: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  category: { minHeight: 44, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1,
    flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { minHeight: 48, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, fontSize: 16 },
  dateButton: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  save: { minHeight: 52, padding: 12, borderRadius: 16, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 10 },
});
