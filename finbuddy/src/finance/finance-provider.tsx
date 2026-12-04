import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSignOut } from '@/auth/use-sign-out';
import { SignOutButton } from '@/components/sign-out-button';
import { useBrandPalette } from '@/hooks/use-brand-palette';
import { useLocalClock } from '@/hooks/use-local-clock';

import { loadFinanceAccount, type AccountProfile } from './database';
import { getLocalMonth } from './expenses';
import { useFinanceActions } from './finance-session';

type FinanceData = Awaited<ReturnType<typeof loadFinanceAccount>>;
type LoadState = { status: 'loading' | 'error' } | { status: 'ready'; data: FinanceData };
const FinanceContext = createContext<FinanceData | null>(null);

export function FinanceProvider({ account, children }: PropsWithChildren<{ account: AccountProfile }>) {
  const { id, name, email, picture } = account;
  const month = getLocalMonth(useLocalClock());
  const { expenseRevision } = useFinanceActions();
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    void loadFinanceAccount({ id, name, email, picture }, month).then(
      (data) => { if (current) setState({ status: 'ready', data }); },
      () => { if (current) setState({ status: 'error' }); },
    );
    return () => { current = false; };
  }, [id, name, email, picture, month, attempt, expenseRevision]);

  if (state.status !== 'ready' || state.data.budget.month !== month) {
    return <FinanceStatus
      message={state.status === 'error' ? 'FinBuddy couldn’t open local storage.' : 'Loading your finances…'}
      error={state.status === 'error'}
      retry={() => {
      setState({ status: 'loading' });
      setAttempt((previous) => previous + 1);
      }}
    />;
  }

  return <FinanceContext.Provider value={state.data}>{children}</FinanceContext.Provider>;
}

export function useFinance() {
  const data = useContext(FinanceContext);
  if (!data) throw new Error('Finance data is only available inside FinanceProvider');
  return data;
}

export function FinanceStatus({ message, error, retry }: { message: string; error: boolean; retry: () => void }) {
  const colors = useBrandPalette();
  const signOut = useSignOut();

  return (
    <SafeAreaView style={[styles.status, { backgroundColor: colors.background }]}>
      <Text accessibilityRole={error ? 'alert' : undefined} style={{ color: colors.ink }}>
        {message}
      </Text>
      {error ? (
        <>
          <Pressable accessibilityRole="button" onPress={retry} style={styles.retry}>
            <Text style={{ color: colors.accent }}>Try again</Text>
          </Pressable>
          <SignOutButton {...signOut} />
          {signOut.error && <Text accessibilityRole="alert" style={{ color: colors.error }}>{signOut.error}</Text>}
        </>
      ) : <ActivityIndicator color={colors.ink} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  status: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
});
