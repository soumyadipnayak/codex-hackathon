import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { FontAwesomeFreeSolid } from '@react-native-vector-icons/fontawesome-free-solid';
import { usePreventRemove, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createExpenseId } from '@/finance/database';
import {
  categoryIds, expenseCategories, formatExpenseDate, getLocalDate, parseMoneyInput,
  type Expense, type ExpenseCategory,
} from '@/finance/expenses';
import { financeErrorMessage, useFinanceActions } from '@/finance/finance-session';
import { useBrandPalette } from '@/hooks/use-brand-palette';

export function AddExpenseScreen() {
  const colors = useBrandPalette();
  const router = useRouter();
  const { currency, submitExpense } = useFinanceActions();
  const [category, setCategory] = useState<ExpenseCategory>();
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => new Date());
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState<Expense>();
  const [error, setError] = useState<string>();
  const saving = useRef(false);
  const allowClose = usePreventRemove(pending);
  const editable = !pending && !submitted;

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/(app)');
  }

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
    setPending(true);
    setError(undefined);
    try {
      if (!expense && category && amountMinor !== null) {
        expense = {
          id: await createExpenseId(), category, title: title.trim(),
          amountMinor, occurredOn: getLocalDate(date), currency,
        };
        setSubmitted(expense);
      }
      if (!expense) return;
      await submitExpense(expense);
      allowClose();
      close();
    } catch (cause) {
      setError(financeErrorMessage(cause, 'Couldn’t confirm the save. Try again to finish saving this expense.'));
    } finally {
      saving.current = false;
      setPending(false);
    }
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
            <Text accessibilityRole="header" style={[styles.title, { color: colors.ink }]}>Add expense</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close add expense"
              accessibilityState={{ disabled: pending }}
              disabled={pending}
              onPress={close}
              style={[styles.close, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <FontAwesomeFreeSolid name="xmark" size={18} color={colors.ink} accessible={false} />
            </Pressable>
          </View>

          <View accessible accessibilityLabel="Upload receipt, coming soon" accessibilityState={{ disabled: true }}
            style={[styles.upload, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <FontAwesomeFreeSolid name="file-arrow-up" size={20} color={colors.secondary} accessible={false} />
            <Text style={[styles.label, { color: colors.secondary }]}>Upload receipt · Coming soon</Text>
          </View>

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
            {pending && <ActivityIndicator color={colors.buttonText} />}
            <Text style={[styles.label, { color: colors.buttonText }]}>
              {pending ? 'Saving expense…' : submitted ? 'Retry save' : 'Save expense'}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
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
