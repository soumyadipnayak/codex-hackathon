import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import {
  createFinanceExpense, deleteFinanceAccount, deleteFinanceExpense, downloadFinanceSnapshot, FinanceApiError,
  updateFinanceExpense, updateFinanceIncome, type OnboardingInput,
} from '@/api/finance';
import { authApiAudience } from '@/auth/config';
import { useAuth0 } from '@/auth/sdk';

import {
  confirmExpenseMutation, confirmIncomeMutation, deferExpenseMutation, deferIncomeMutation, deleteDeviceExpense,
  deleteLocalFinanceAccount, loadOfflineAccount, queueExpenseMutation, readExpenseMutation, readIncomeMutation,
  saveCloudFinanceSnapshot, saveMonthlyIncome, updateDeviceExpense, type AccountProfile,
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
  refreshAvailable: boolean;
  refreshError: string | null;
  expenseRevision: number;
  submitOnboarding: (input: OnboardingInput) => Promise<void>;
  updateMonthlyIncome: (monthlyIncomeMinor: number) => Promise<void>;
  refreshFinance: () => Promise<void>;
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
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const session = useRef<AbortController | null>(null);
  const financeSync = useRef<AbortController | null>(null);
  const syncWork = useRef<Promise<void>>(Promise.resolve());
  const refreshAfterCreate = useRef(false);
  const cloudDeletionConfirmed = useRef(false);
  const wakeSync = useRef<() => void>(() => {});
  const { id, name, email, picture } = account;

  const serializeSync = useCallback(function serialize<T>(work: () => Promise<T>) {
    const request = syncWork.current.then(work, work);
    syncWork.current = request.then(() => undefined, () => undefined);
    return request;
  }, []);

  const refreshFinanceSnapshot = useCallback(async (signal: AbortSignal, reportError = false) => {
    try {
      const token = await financeAccessToken(getCredentials);
      const snapshot = await downloadFinanceSnapshot(token, signal);
      const onboarded = await saveCloudFinanceSnapshot({ id, name, email, picture }, snapshot, signal);
      if (onboarded && (!snapshot.currency || snapshot.monthlyIncomeMinor === null)) {
        throw new Error('Account profile is incomplete');
      }
      const localAccount = onboarded ? await loadOfflineAccount(id) : null;
      if (onboarded && (!localAccount?.currency || localAccount.monthlyIncomeMinor === null)) {
        throw new Error('Local finance profile is incomplete');
      }
      if (signal.aborted) return;
      setExpenseRevision((previous) => previous + 1);
      setRefreshError(null);
      setState(onboarded && localAccount?.currency && localAccount.monthlyIncomeMinor !== null
        ? {
          status: 'ready', currency: localAccount.currency,
          monthlyIncomeMinor: localAccount.monthlyIncomeMinor,
        }
        : { status: 'onboarding' });
    } catch (error) {
      if (error instanceof FinanceApiError && error.status === 410) {
        setRefreshError(null);
        setState({ status: 'deletion' });
        return;
      }
      if (reportError && !signal.aborted) {
        setRefreshError(financeErrorMessage(error, 'FinBuddy couldn’t refresh your finances. Try again.'));
      }
      throw error;
    }
  }, [getCredentials, id, name, email, picture]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    session.current = controller;
    async function load() {
      const cachedAccount = await loadOfflineAccount(id).catch(() => undefined);
      if (signal.aborted) return;
      setStartupSyncFinished(false);
      let hasCachedAccount = false;
      if (cachedAccount?.currency && cachedAccount.monthlyIncomeMinor !== null) {
        setState({
          status: 'ready', currency: cachedAccount.currency, monthlyIncomeMinor: cachedAccount.monthlyIncomeMinor,
        });
        hasCachedAccount = true;
      }
      try {
        const { onboarded, localAccount } = await serializeSync(async () => {
          const token = await financeAccessToken(getCredentials);
          const snapshot = await downloadFinanceSnapshot(token, signal);
          const onboarded = await saveCloudFinanceSnapshot({ id, name, email, picture }, snapshot, signal);
          if (onboarded && (!snapshot.currency || snapshot.monthlyIncomeMinor === null)) {
            throw new Error('Account profile is incomplete');
          }
          const localAccount = onboarded ? await loadOfflineAccount(id) : null;
          if (onboarded && (!localAccount?.currency || localAccount.monthlyIncomeMinor === null)) {
            throw new Error('Local finance profile is incomplete');
          }
          return { onboarded, localAccount };
        });
        if (signal.aborted) return;
        setExpenseRevision((previous) => previous + 1);
        setState(onboarded && localAccount?.currency && localAccount.monthlyIncomeMinor !== null
          ? {
            status: 'ready', currency: localAccount.currency,
            monthlyIncomeMinor: localAccount.monthlyIncomeMinor,
          }
          : { status: 'onboarding' });
      } catch (error) {
        if (signal.aborted) return;
        if (error instanceof FinanceApiError && error.status === 410) {
          setState({ status: 'deletion' });
          return;
        }
        const canUseCache = !(error instanceof FinanceApiError) || error.status >= 500;
        if (!(hasCachedAccount && canUseCache)) {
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
  }, [id, name, email, picture, getCredentials, attempt, serializeSync]);

  // Apply the startup snapshot before uploading queued changes.
  const ready = state.status === 'ready' && startupSyncFinished;
  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    financeSync.current = controller;
    const { signal } = controller;
    async function drain() {
      if (signal.aborted) return;
      let createdExpense = false;
      while (!signal.aborted) {
        const income = await readIncomeMutation(id);
        if (income && !signal.aborted) {
          try {
            const token = await financeAccessToken(getCredentials);
            await updateFinanceIncome(income.monthlyIncomeMinor, token, signal);
            await confirmIncomeMutation(id, income.monthlyIncomeMinor, signal);
          } catch {
            if (!signal.aborted) await deferIncomeMutation(id, income.monthlyIncomeMinor);
          }
          continue;
        }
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
          if (kind === 'create') createdExpense = true;
        } catch {
          if (!signal.aborted) await deferExpenseMutation(id, job.id);
        }
      }
      if (createdExpense) refreshAfterCreate.current = true;
      if (refreshAfterCreate.current && !signal.aborted) {
        refreshAfterCreate.current = false;
        await refreshFinanceSnapshot(signal, true);
      }
    }
    let taskPending = false;
    let runAgain = false;
    const kick = () => {
      if (signal.aborted || (AppState.currentState !== 'active' && AppState.currentState !== null)) return;
      if (taskPending) {
        runAgain = true;
        return;
      }
      taskPending = true;
      void serializeSync(drain).catch(() => {}).finally(() => {
        taskPending = false;
        if (runAgain && !signal.aborted) {
          runAgain = false;
          kick();
        }
      });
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
  }, [ready, id, getCredentials, refreshFinanceSnapshot, serializeSync]);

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
    await saveMonthlyIncome(id, monthlyIncomeMinor, signal);
    if (signal.aborted) throw new Error('Monthly income update was cancelled');
    setState((current) => current.status === 'ready'
      ? { ...current, monthlyIncomeMinor }
      : current);
    refreshExpenses(signal);
    wakeSync.current();
  }

  async function refreshFinance() {
    const signal = getExpenseSignal();
    await serializeSync(async () => {
      await refreshFinanceSnapshot(signal);
      refreshAfterCreate.current = false;
    });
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
    financeSync.current?.abort();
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
    incomeEditable: state.status === 'ready',
    refreshAvailable: state.status === 'ready' && startupSyncFinished,
    refreshError,
    expenseRevision,
    submitOnboarding,
    updateMonthlyIncome,
    refreshFinance,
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
