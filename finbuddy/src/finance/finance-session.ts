import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import {
  createFinanceExpense, deleteFinanceAccount, deleteFinanceExpense, downloadFinanceSnapshot, FinanceApiError,
  updateFinanceExpense, updateFinanceIncome, type OnboardingInput,
} from '@/api/finance';
import { authApiAudience } from '@/auth/config';
import { useAuth0 } from '@/auth/sdk';

import {
  confirmExpenseMutation, deferExpenseMutation, deleteDeviceExpense, deleteLocalFinanceAccount, loadOfflineAccount,
  queueExpenseMutation, readExpenseMutation, saveCloudFinanceSnapshot, saveMonthlyIncome, updateDeviceExpense,
  type AccountProfile,
} from './database';
import type { Expense, StoredExpense } from './expenses';

type SessionState =
  | { status: 'syncing' | 'onboarding' | 'deletion' }
  | { status: 'ready'; currency: string; monthlyIncomeMinor: number }
  | { status: 'error'; message: string };
type FinanceActions = {
  accountId: string;
  currency: string | null;
  monthlyIncomeMinor: number | null;
  incomeEditable: boolean;
  expenseRevision: number;
  submitOnboarding: (input: OnboardingInput) => Promise<void>;
  updateMonthlyIncome: (monthlyIncomeMinor: number) => Promise<void>;
  submitExpense: (expense: Expense) => Promise<void>;
  editExpense: (original: StoredExpense, expense: Expense) => Promise<void>;
  removeExpense: (expense: StoredExpense) => Promise<void>;
  deleteAccount: () => Promise<void>;
};
export const FinanceActionsContext = createContext<FinanceActions | null>(null);

export function useFinanceActions() {
  const actions = useContext(FinanceActionsContext);
  if (!actions) throw new Error('Finance actions require a finance session');
  return actions;
}

export function useFinanceSession(account: AccountProfile) {
  const { getCredentials, clearCredentials } = useAuth0();
  const [state, setState] = useState<SessionState>({ status: 'syncing' });
  const [attempt, setAttempt] = useState(0);
  const [expenseRevision, setExpenseRevision] = useState(0);
  const [startupSyncFinished, setStartupSyncFinished] = useState(false);
  const session = useRef<AbortController | null>(null);
  const expenseSync = useRef<AbortController | null>(null);
  const cloudDeletionConfirmed = useRef(false);
  const wakeSync = useRef<() => void>(() => {});
  const { id, name, email, picture } = account;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    session.current = controller;
    async function load() {
      const cachedAccount = await loadOfflineAccount(id).catch(() => undefined);
      if (signal.aborted) return;
      setStartupSyncFinished(false);
      if (cachedAccount) setState({
        status: 'ready', currency: cachedAccount.currency, monthlyIncomeMinor: cachedAccount.monthlyIncomeMinor,
      });
      try {
        const token = await financeAccessToken(getCredentials);
        const snapshot = await downloadFinanceSnapshot(token, signal);
        const onboarded = await saveCloudFinanceSnapshot({ id, name, email, picture }, snapshot, signal);
        if (onboarded && (!snapshot.currency || snapshot.monthlyIncomeMinor === null)) {
          throw new Error('Account profile is incomplete');
        }
        if (signal.aborted) return;
        setExpenseRevision((previous) => previous + 1);
        setState(onboarded && snapshot.currency && snapshot.monthlyIncomeMinor !== null
          ? {
            status: 'ready', currency: snapshot.currency,
            monthlyIncomeMinor: snapshot.monthlyIncomeMinor,
          }
          : { status: 'onboarding' });
      } catch (error) {
        if (signal.aborted) return;
        if (error instanceof FinanceApiError && error.status === 410) {
          setState({ status: 'deletion' });
          return;
        }
        const canUseCache = !(error instanceof FinanceApiError) || error.status >= 500;
        if (!(cachedAccount && canUseCache)) {
          setState({
            status: 'error', message: financeErrorMessage(error, 'FinBuddy couldn’t sync your account. Try again.'),
          });
        }
      } finally {
        if (!signal.aborted) setStartupSyncFinished(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [id, name, email, picture, getCredentials, attempt]);

  // Apply the startup snapshot before uploading queued changes.
  const ready = state.status === 'ready' && startupSyncFinished;
  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    expenseSync.current = controller;
    const { signal } = controller;
    let running = false;
    async function drain() {
      if (running || signal.aborted) return;
      running = true;
      try {
        while (!signal.aborted) {
          const job = await readExpenseMutation(id);
          if (!job || signal.aborted) break;
          const { kind, expense } = job.mutation;
          try {
            const token = await financeAccessToken(getCredentials);
            const saved = kind === 'create'
              ? await createFinanceExpense(expense, token, signal)
              : kind === 'edit'
                ? await updateFinanceExpense(expense.id, null, expense, token, signal)
                : await deleteFinanceExpense(expense.id, token, signal);
            await confirmExpenseMutation(id, job.id, saved, signal);
          } catch {
            if (!signal.aborted) await deferExpenseMutation(id, job.id);
          }
        }
      } finally {
        running = false;
      }
    }
    const kick = () => {
      if (AppState.currentState === 'active' || AppState.currentState === null) {
        void drain().catch(() => {});
      }
    };
    wakeSync.current = kick;
    kick();
    const timer = setInterval(kick, 15_000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') kick();
    });
    return () => {
      controller.abort();
      clearInterval(timer);
      subscription.remove();
      wakeSync.current = () => {};
    };
  }, [ready, id, getCredentials]);

  async function submitOnboarding(input: OnboardingInput) {
    const signal = session.current?.signal;
    if (!signal || signal.aborted) throw new Error('Finance session is unavailable');
    const token = await financeAccessToken(getCredentials);
    const snapshot = await downloadFinanceSnapshot(token, signal, input);
    const onboarded = await saveCloudFinanceSnapshot(account, snapshot, signal);
    if (onboarded && snapshot.currency && snapshot.monthlyIncomeMinor !== null && !signal.aborted) {
      setState({
        status: 'ready', currency: snapshot.currency, monthlyIncomeMinor: snapshot.monthlyIncomeMinor,
      });
    }
  }

  async function updateMonthlyIncome(monthlyIncomeMinor: number) {
    const signal = getExpenseSignal();
    const token = await financeAccessToken(getCredentials);
    const savedIncome = await updateFinanceIncome(monthlyIncomeMinor, token, signal);
    await saveMonthlyIncome(id, savedIncome, signal);
    if (signal.aborted) throw new Error('Monthly income update was cancelled');
    setState((current) => current.status === 'ready'
      ? { ...current, monthlyIncomeMinor: savedIncome }
      : current);
    refreshExpenses(signal);
  }

  function getExpenseSignal() {
    const signal = session.current?.signal;
    if (state.status !== 'ready' || !signal || signal.aborted) throw new Error('Finance session is unavailable');
    return signal;
  }

  function refreshExpenses(signal: AbortSignal) {
    if (signal.aborted) throw new Error('Expense request was cancelled');
    setExpenseRevision((previous) => previous + 1);
  }

  async function submitExpense(expense: Expense) {
    const signal = getExpenseSignal();
    await queueExpenseMutation(id, { kind: 'create', expense }, signal);
    refreshExpenses(signal);
    wakeSync.current();
  }

  async function editExpense(original: StoredExpense, expense: Expense) {
    const signal = getExpenseSignal();
    if (original.cloudId) {
      await queueExpenseMutation(id, { kind: 'edit', expense: { ...expense, id: original.cloudId } }, signal);
    } else {
      await updateDeviceExpense(id, expense, signal);
    }
    refreshExpenses(signal);
    wakeSync.current();
  }

  async function removeExpense(expense: StoredExpense) {
    const signal = getExpenseSignal();
    if (expense.cloudId) {
      const { cloudId, title, category, amountMinor, occurredOn, currency } = expense;
      await queueExpenseMutation(id, {
        kind: 'delete', expense: { id: cloudId, title, category, amountMinor, occurredOn, currency },
      }, signal);
    } else {
      await deleteDeviceExpense(id, expense.id, signal);
    }
    refreshExpenses(signal);
    wakeSync.current();
  }

  async function deleteAccount() {
    if (!cloudDeletionConfirmed.current) {
      const signal = session.current?.signal;
      if (!signal || signal.aborted) throw new Error('Finance session is unavailable');
      const token = await financeAccessToken(getCredentials);
      await deleteFinanceAccount(token, signal);
      cloudDeletionConfirmed.current = true;
    }
    session.current?.abort();
    expenseSync.current?.abort();
    try {
      await deleteLocalFinanceAccount(id);
      await clearCredentials();
    } catch (error) {
      setState({ status: 'deletion' });
      throw error;
    }
  }

  function retry() {
    setState({ status: 'syncing' });
    setStartupSyncFinished(false);
    setAttempt((previous) => previous + 1);
  }

  const actions: FinanceActions = {
    accountId: id,
    currency: state.status === 'ready' ? state.currency : null,
    monthlyIncomeMinor: state.status === 'ready' ? state.monthlyIncomeMinor : null,
    incomeEditable: state.status === 'ready' && startupSyncFinished,
    expenseRevision,
    submitOnboarding,
    updateMonthlyIncome,
    submitExpense,
    editExpense,
    removeExpense,
    deleteAccount,
  };
  return { state, retry, actions };
}

async function financeAccessToken(getCredentials: ReturnType<typeof useAuth0>['getCredentials']) {
  if (!authApiAudience) throw new Error('FinBuddy API audience is not configured');
  const credentials = await getCredentials().catch(() => undefined);
  if (!credentials?.accessToken) throw new FinanceApiError(401);
  return credentials.accessToken;
}

export function financeErrorMessage(error: unknown, fallback: string) {
  if (error instanceof FinanceApiError && error.status === 401) {
    return 'Your API session has expired. Log out and sign in again.';
  }
  return fallback;
}
