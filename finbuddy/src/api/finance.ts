import { categoryIds, type CloudExpense, type Expense, type ExpenseCategory, type MonthlySpending } from '@/finance/expenses';

import { requestApi } from './client';

export type OnboardingInput = {
  currency: string;
  timeZone: string;
  monthlyIncomeMinor: number;
  monthlySpending: MonthlySpending[];
};
type AccountState = {
  currency: string | null;
  timeZone: string | null;
  monthlyIncomeMinor: number | null;
  monthlySpending: MonthlySpending[];
  onboardingComplete: string | null;
  userCategory: string | null;
};
export type FinanceSnapshot = AccountState & { expenses: CloudExpense[] };
type FinanceMutation =
  | { method: 'PUT'; payload: OnboardingInput | { monthlyIncomeMinor: number } }
  | { method: 'POST'; payload: Omit<Expense, 'category'> & { categoryId: ExpenseCategory } }
  | { method: 'PATCH'; payload: Pick<Expense, 'title' | 'amountMinor' | 'occurredOn'> &
    { categoryId: ExpenseCategory; expectedUpdatedAt?: string } }
  | { method: 'PUT' | 'DELETE'; payload?: undefined };

export class FinanceApiError extends Error {
  constructor(public readonly status: number) {
    super(`FinBuddy API returned HTTP ${status}`);
  }
}

async function requestFinance(
  path: '/v1/me' | `/v1/me/${string}`,
  token: string,
  signal: AbortSignal,
  mutation?: FinanceMutation,
): Promise<unknown> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal.aborted) abort();
  signal.addEventListener('abort', abort);
  // Allow the full health retry plus time for the endpoint to respond.
  const deadline = setTimeout(abort, 55_000);
  try {
    const response = await requestApi(path, {
      method: mutation?.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        ...(mutation?.payload ? { 'Content-Type': 'application/json' } : {}),
      },
      body: mutation?.payload && JSON.stringify(mutation.payload),
      signal: controller.signal,
    });
    if (!response.ok) throw new FinanceApiError(response.status);
    if (mutation?.method === 'DELETE') {
      if (response.status !== 204) throw new Error('Account deletion was not confirmed');
      return;
    }
    return await response.json();
  } finally {
    clearTimeout(deadline);
    signal.removeEventListener('abort', abort);
  }
}

export async function deleteFinanceAccount(token: string, signal: AbortSignal) {
  await requestFinance('/v1/me', token, signal, { method: 'DELETE' });
}

export async function updateFinanceIncome(monthlyIncomeMinor: number, token: string, signal: AbortSignal) {
  const result = record(await requestFinance('/v1/me/income', token, signal, {
    method: 'PUT',
    payload: { monthlyIncomeMinor },
  }));
  if (!isAmount(result.monthlyIncomeMinor) || result.monthlyIncomeMinor !== monthlyIncomeMinor) {
    throw new Error('Unexpected monthly income update response');
  }
  return result.monthlyIncomeMinor;
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid finance response');
  return value as Record<string, unknown>;
}

function isAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function nullableText(value: unknown): value is string | null {
  return value === null || (typeof value === 'string' && value.length > 0);
}

function readAccountState(value: unknown): AccountState {
  const { onboarded, onboardingComplete, monthlyIncomeMinor, monthlySpending, currency, timeZone, userCategory } =
    record(value);
  if (
    !nullableText(onboardingComplete) || onboarded !== (onboardingComplete !== null) ||
    !nullableText(currency) || (currency !== null && !/^[A-Z]{3}$/.test(currency)) ||
    !nullableText(timeZone) || !nullableText(userCategory) ||
    (monthlyIncomeMinor !== null && !isAmount(monthlyIncomeMinor)) || !Array.isArray(monthlySpending)
  ) throw new Error('Invalid finance account response');

  const spending = monthlySpending.map((value): MonthlySpending => {
    const { month, amountMinor } = record(value);
    if (
      typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])-01$/.test(month) ||
      (amountMinor !== null && !isAmount(amountMinor))
    ) throw new Error('Invalid onboarding history');
    return { month, amountMinor };
  });
  if (onboardingComplete && (
    !Number.isFinite(Date.parse(onboardingComplete)) || !currency || !timeZone || monthlyIncomeMinor === null ||
    spending.length !== 6 || new Set(spending.map((row) => row.month)).size !== 6 ||
    spending.filter((row) => row.amountMinor !== null).length < 4
  )) throw new Error('Incomplete onboarding history');
  if (!onboardingComplete && spending.length > 0) throw new Error('Unexpected onboarding history');
  return { onboardingComplete, monthlyIncomeMinor, monthlySpending: spending, currency, timeZone, userCategory };
}

function readExpense(value: unknown): CloudExpense {
  const { id, categoryId, title, amountMinor, occurredOn, currency, updatedAt, deletedAt = null } = record(value);
  const category = categoryIds.find((candidate: ExpenseCategory) => candidate === categoryId);
  if (
    typeof id !== 'string' || !id || !category || typeof title !== 'string' || !title ||
    !isAmount(amountMinor) || amountMinor === 0 ||
    typeof occurredOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(occurredOn) ||
    typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency) ||
    typeof updatedAt !== 'string' || !Number.isFinite(Date.parse(updatedAt)) ||
    (deletedAt !== null && deletedAt !== updatedAt)
  ) throw new Error('Invalid finance expense response');
  return { id, category, title, amountMinor, occurredOn, currency, updatedAt, deletedAt };
}

async function downloadExpenses(token: string, signal: AbortSignal): Promise<CloudExpense[]> {
  const expenses = new Map<string, CloudExpense>();
  let path: `/v1/me/expenses${string}` = '/v1/me/expenses?limit=100&includeDeleted=true';
  while (true) {
    const page = record(await requestFinance(path, token, signal));
    if (!Array.isArray(page.expenses)) throw new Error('Invalid finance expense page');
    const rows = page.expenses.map(readExpense);
    for (const expense of rows) {
      if (expenses.has(expense.id)) throw new Error('Overlapping finance expense pages');
      expenses.set(expense.id, expense);
    }
    if (page.nextCursor === null) return [...expenses.values()];
    const cursor = record(page.nextCursor);
    const last = rows.at(-1);
    if (!last || last.id !== cursor.id || last.occurredOn !== cursor.occurredOn) {
      throw new Error('Invalid finance expense cursor');
    }
    path = `/v1/me/expenses?limit=100&includeDeleted=true&beforeDate=${last.occurredOn}&beforeId=${encodeURIComponent(last.id)}`;
  }
}

export async function downloadFinanceSnapshot(
  accessToken: string, signal: AbortSignal, onboarding?: OnboardingInput,
): Promise<FinanceSnapshot> {
  const state = readAccountState(onboarding
    ? await requestFinance('/v1/me/onboarding', accessToken, signal, { method: 'PUT', payload: onboarding })
    : await requestFinance('/v1/me/bootstrap', accessToken, signal));
  if (onboarding && !state.onboardingComplete) throw new Error('Onboarding was not confirmed');
  const expenses = state.onboardingComplete ? await downloadExpenses(accessToken, signal) : [];
  return { ...state, expenses };
}

export async function createFinanceExpense(expense: Expense, accessToken: string, signal: AbortSignal) {
  const { category, ...fields } = expense;
  const saved = readExpense(await requestFinance('/v1/me/expenses', accessToken, signal, {
    method: 'POST',
    payload: { ...fields, categoryId: category },
  }));
  if (saved.id !== expense.id || saved.deletedAt !== null) throw new Error('Unexpected expense save response');
  return saved;
}

export async function updateFinanceExpense(
  id: string, updatedAt: string | null, expense: Expense, token: string, signal: AbortSignal,
) {
  const saved = readExpense(await requestFinance(`/v1/me/expenses/${encodeURIComponent(id)}`, token, signal, {
    method: 'PATCH',
    payload: {
      categoryId: expense.category, title: expense.title, amountMinor: expense.amountMinor,
      occurredOn: expense.occurredOn, expectedUpdatedAt: updatedAt ?? undefined,
    },
  }));
  if (saved.id !== id || saved.deletedAt !== null) throw new Error('Unexpected expense update response');
  return saved;
}

export async function deleteFinanceExpense(id: string, token: string, signal: AbortSignal) {
  const deleted = readExpense(await requestFinance(
    `/v1/me/expenses/${encodeURIComponent(id)}/deletion`, token, signal, { method: 'PUT' },
  ));
  if (deleted.id !== id || !deleted.deletedAt) throw new Error('Unexpected expense deletion response');
  return deleted;
}
