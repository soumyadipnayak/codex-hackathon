import { FontAwesomeFreeSolid } from '@react-native-vector-icons/fontawesome-free-solid';
import { usePreventRemove, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getProfile } from '@/auth/profile';
import { useAuth0 } from '@/auth/sdk';
import { useAuthAction } from '@/auth/use-auth-action';
import { ProfileAvatar } from '@/components/profile-avatar';
import { expenseAmountInput, formatMoney, parseMoneyInput } from '@/finance/expenses';
import { financeErrorMessage, useFinanceActions } from '@/finance/finance-session';
import { useBrandPalette } from '@/hooks/use-brand-palette';

export function ProfileScreen({ recovery = false }: { recovery?: boolean }) {
  const colors = useBrandPalette();
  const router = useRouter();
  const { user, clearCredentials } = useAuth0();
  const { name, initials, avatarUrls } = getProfile(user);
  const signInAgain = useAuthAction(clearCredentials, 'Couldn’t clear your session. Try again.');
  const { currency, deleteAccount, incomeEditable, monthlyIncomeMinor, updateMonthlyIncome } = useFinanceActions();
  const running = useRef(false);
  const [pendingAction, setPendingAction] = useState<'deletion' | 'income' | null>(null);
  const [error, setError] = useState<string>();
  const [incomeInput, setIncomeInput] = useState('');
  const [editingIncome, setEditingIncome] = useState(false);
  const [incomeError, setIncomeError] = useState<string>();
  const pending = pendingAction !== null;
  usePreventRemove(pending);

  async function remove() {
    if (running.current) return;
    running.current = true;
    setPendingAction('deletion');
    setError(undefined);
    try {
      await deleteAccount();
    } catch (cause) {
      setError(financeErrorMessage(cause, 'Deletion could not be confirmed. Check your connection and try again.'));
    } finally {
      running.current = false;
      setPendingAction(null);
    }
  }

  function confirm() {
    Alert.alert(
      'Delete your FinBuddy data?',
      'This permanently removes your FinBuddy account and expense history, including any changes saved only on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete Data', style: 'destructive', onPress: () => void remove() },
      ],
    );
  }

  function editIncome() {
    if (monthlyIncomeMinor === null || !currency) return;
    setIncomeInput(expenseAmountInput(monthlyIncomeMinor, currency));
    setIncomeError(undefined);
    setEditingIncome(true);
  }

  async function saveIncome() {
    if (running.current) return;
    const amount = parseMoneyInput(incomeInput, currency ?? 'INR');
    if (amount === null) {
      setIncomeError('Enter a valid amount using your account currency’s decimal places.');
      return;
    }
    if (amount === monthlyIncomeMinor) {
      setEditingIncome(false);
      setIncomeError(undefined);
      return;
    }

    running.current = true;
    setPendingAction('income');
    setIncomeError(undefined);
    try {
      await updateMonthlyIncome(amount);
      setEditingIncome(false);
    } catch (cause) {
      setIncomeError(financeErrorMessage(cause, 'FinBuddy couldn’t update your monthly income. Check your connection and try again.'));
    } finally {
      running.current = false;
      setPendingAction(null);
    }
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <View style={styles.header}>
            {!recovery && (
              <Pressable accessibilityRole="button" accessibilityLabel="Back" disabled={pending}
                onPress={() => router.canGoBack() ? router.back() : router.replace('/settings')}
                style={[styles.back, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <FontAwesomeFreeSolid name="arrow-left" size={17} color={colors.ink} accessible={false} />
              </Pressable>
            )}
            <Text accessibilityRole="header" style={[styles.heading, { color: colors.ink }]}>Profile</Text>
          </View>
          <View style={styles.identity}>
            <ProfileAvatar key={JSON.stringify(avatarUrls)} initials={initials} urls={avatarUrls} size={96} />
            <Text style={[styles.name, { color: colors.ink }]}>{name}</Text>
          </View>
          {!recovery && monthlyIncomeMinor !== null && currency && (
            <View style={[styles.incomeCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.incomeHeader}>
                <View style={styles.incomeDetails}>
                  <Text style={[styles.label, { color: colors.ink }]}>Monthly income</Text>
                  <Text style={[styles.incomeValue, { color: colors.ink }]}>{formatMoney(monthlyIncomeMinor, currency)}</Text>
                </View>
                {!editingIncome && (
                  <Pressable accessibilityRole="button" accessibilityLabel="Edit monthly income"
                    accessibilityState={{ disabled: pending || signInAgain.pending || !incomeEditable }}
                    disabled={pending || signInAgain.pending || !incomeEditable} onPress={editIncome}
                    style={[styles.editButton, { borderColor: colors.border }]}>
                    <Text style={[styles.editLabel, { color: colors.accent }]}>Edit</Text>
                  </Pressable>
                )}
              </View>
              {editingIncome && (
                <>
                  <TextInput
                    accessibilityLabel={`Monthly income in ${currency}`}
                    editable={!pending && !signInAgain.pending}
                    keyboardType="decimal-pad"
                    maxLength={19}
                    onChangeText={setIncomeInput}
                    placeholder="0.00"
                    placeholderTextColor={colors.secondary}
                    style={[styles.input, { color: colors.ink, borderColor: colors.border }]}
                    value={incomeInput}
                  />
                  <View style={styles.incomeActions}>
                    <Pressable accessibilityRole="button" disabled={pending || signInAgain.pending}
                      onPress={() => { setEditingIncome(false); setIncomeError(undefined); }}
                      style={[styles.action, styles.secondaryAction, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                      <Text style={[styles.label, { color: colors.accent }]}>Cancel</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button"
                      accessibilityState={{
                        busy: pending, disabled: pending || signInAgain.pending || !incomeEditable,
                      }}
                      disabled={pending || signInAgain.pending || !incomeEditable} onPress={() => void saveIncome()}
                      style={[styles.action, styles.incomeAction, { backgroundColor: colors.button, borderColor: colors.button }]}>
                      {pending && <ActivityIndicator color={colors.buttonText} />}
                      <Text style={[styles.label, { color: colors.buttonText }]}>
                        {pending ? 'Saving…' : 'Save income'}
                      </Text>
                    </Pressable>
                  </View>
                  {incomeError && <Text accessibilityRole="alert" style={{ color: colors.error }}>{incomeError}</Text>}
                </>
              )}
            </View>
          )}
          {recovery && (
            <Text style={{ color: colors.secondary }}>
              Finish a pending deletion, or sign in again to start a new account.
            </Text>
          )}
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: pending, busy: pending }}
            disabled={pending || signInAgain.pending} onPress={recovery ? () => void remove() : confirm}
            style={[styles.action, { backgroundColor: colors.surface, borderColor: colors.error }]}>
            {pendingAction === 'deletion' && <ActivityIndicator color={colors.error} />}
            <Text style={[styles.label, { color: colors.error }]}>
            {pendingAction === 'deletion' ? 'Deleting data…' : recovery ? 'Finish deletion' : 'Delete Data'}
            </Text>
          </Pressable>
          {recovery && (
            <Pressable accessibilityRole="button" disabled={pending || signInAgain.pending}
              onPress={signInAgain.run}
              style={[styles.action, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.label, { color: colors.accent }]}>Sign in again</Text>
            </Pressable>
          )}
          {error && <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text>}
          {signInAgain.error && <Text accessibilityRole="alert" style={{ color: colors.error }}>{signInAgain.error}</Text>}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', padding: 20, gap: 20 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heading: { fontSize: 34, fontWeight: '800' },
  back: {
    width: 44, height: 44, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center',
  },
  identity: { alignItems: 'center', gap: 12, paddingVertical: 12 },
  name: { fontSize: 24, fontWeight: '700', textAlign: 'center' },
  incomeCard: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 14 },
  incomeHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  incomeDetails: { flex: 1, gap: 4 },
  incomeValue: { fontSize: 22, fontWeight: '700' },
  help: { fontSize: 13, lineHeight: 18 },
  editButton: { minWidth: 56, minHeight: 44, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  editLabel: { fontSize: 15, fontWeight: '700' },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, textAlign: 'right', fontSize: 17 },
  incomeActions: { flexDirection: 'row', gap: 10 },
  action: {
    minHeight: 52, borderWidth: 1, borderRadius: 15, flexDirection: 'row',
    justifyContent: 'center', alignItems: 'center', gap: 10,
  },
  incomeAction: { flex: 1 },
  secondaryAction: { flex: 0.7 },
  label: { fontSize: 16, fontWeight: '700' },
});
