export const categoryIds = ['food', 'bills', 'rent', 'misc'] as const;
export type ExpenseCategory = (typeof categoryIds)[number];

export const expenseCategories = {
  food: { label: 'Food', icon: 'utensils', color: '#C4EF9F', ink: '#263F22' },
  bills: { label: 'Bills', icon: 'file-invoice', color: '#AFC8F8', ink: '#293D62' },
  rent: { label: 'Rent', icon: 'house', color: '#7EBF9F', ink: '#163D2E' },
  misc: { label: 'Misc.', icon: 'shapes', color: '#F4CA83', ink: '#533A16' },
} as const satisfies Record<ExpenseCategory, { label: string; icon: string; color: string; ink: string }>;

export type ExpenseCategoryDetails = {
  label: string;
  icon: (typeof expenseCategories)[ExpenseCategory]['icon'];
  color: string;
  ink: string;
};
export type ExpenseCategories = Record<ExpenseCategory, ExpenseCategoryDetails>;

export type Expense = {
  id: string;
  title: string;
  category: ExpenseCategory;
  amountMinor: number;
  occurredOn: string;
  currency: string;
};

export type CloudExpense = Expense & { updatedAt: string; deletedAt: string | null };
export type StoredExpense = Expense & { cloudId: string | null; updatedAt: string | null };

export type MonthlySpending = { month: string; amountMinor: number | null };
type ExpenseHistoryItem =
  | { type: 'expense'; id: string; expense: StoredExpense }
  | { type: 'monthly'; id: string; amountMinor: number };

export function getExpenseSections(
  expenses: readonly StoredExpense[], monthlySpending: readonly MonthlySpending[], hasMore: boolean,
) {
  const months = new Map<string, ExpenseHistoryItem[]>();
  const oldestLoadedMonth = expenses.at(-1)?.occurredOn.slice(0, 7);
  for (const { month, amountMinor } of monthlySpending) {
    const period = month.slice(0, 7);
    if (amountMinor === null || (hasMore && (!oldestLoadedMonth || period < oldestLoadedMonth))) continue;
    months.set(period, [{ type: 'monthly', id: `monthly-${period}`, amountMinor }]);
  }
  for (const expense of expenses) {
    const month = expense.occurredOn.slice(0, 7);
    const items = months.get(month) ?? [];
    items.push({ type: 'expense', id: expense.id, expense });
    months.set(month, items);
  }
  return [...months.entries()]
    .sort(([first], [second]) => second.localeCompare(first))
    .map(([month, data]) => ({ key: month, month, data }));
}

export type MonthlyBudget = { month: string; expectedMinor: number | null; currency: string };
export type CategorySpending = { id: ExpenseCategory; amountMinor: number };

export function getLocalMonth(now: Date) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function getLocalDate(now: Date) {
  return `${getLocalMonth(now)}-${String(now.getDate()).padStart(2, '0')}`;
}

export function expenseAmountInput(amountMinor: number, currency: string) {
  const places = getMinorUnitPlaces(getMoneyFormatter(currency));
  const digits = String(amountMinor).padStart(places + 1, '0');
  return places === 0 ? digits : `${digits.slice(0, -places)}.${digits.slice(-places)}`;
}

export function getMonthBudget(
  month: string,
  saved: { budgetMonth: string; expectedMinor: number; currency?: string | null; monthlyIncomeMinor?: number | null },
): MonthlyBudget {
  const income = saved.monthlyIncomeMinor;
  // Round 7/10 in minor units without multiplying the full income first.
  const incomeBudget = income == null ? null : Math.floor(income / 10) * 7 + Math.round((income % 10) * 7 / 10);
  return {
    month,
    currency: saved.currency ?? 'INR',
    expectedMinor: saved.budgetMonth === month ? saved.expectedMinor : incomeBudget,
  };
}

export function getBudgetSummary(budget: MonthlyBudget, spending: readonly CategorySpending[]) {
  const totals = new Map(spending.map(({ id, amountMinor }) => [id, amountMinor]));
  const categories = categoryIds.map((id) => ({ id, amountMinor: totals.get(id) ?? 0 }));
  const spentMinor = categories.reduce((sum, item) => sum + item.amountMinor, 0);
  const remainingMinor = budget.expectedMinor === null ? null : budget.expectedMinor - spentMinor;
  return {
    spentMinor,
    remainingMinor,
    exhausted: remainingMinor !== null && remainingMinor <= 0 && (budget.expectedMinor !== 0 || spentMinor > 0),
    categories,
  };
}

export function getGreeting(hour: number) {
  if (hour >= 5 && hour < 12) return 'Good Morning';
  if (hour >= 12 && hour < 17) return 'Good Afternoon';
  if (hour >= 17 && hour < 21) return 'Good Evening';
  return 'Good Night';
}

const moneyFormatters = new Map<string, Intl.NumberFormat>();
const date = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const month = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });

function getMoneyFormatter(currency: string) {
  let formatter = moneyFormatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency });
    moneyFormatters.set(currency, formatter);
  }
  return formatter;
}

function getMinorUnitPlaces(formatter: Intl.NumberFormat) {
  return formatter.resolvedOptions().maximumFractionDigits ?? 2;
}

export function parseMoneyInput(input: string, currency = 'INR') {
  const value = input.trim();
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  const places = getMinorUnitPlaces(getMoneyFormatter(currency));
  if (fraction.length > places || (places === 0 && value.includes('.'))) return null;
  const amount = Number(whole) * (10 ** places) + Number(fraction.padEnd(places, '0'));
  return Number.isSafeInteger(amount) ? amount : null;
}

export function formatMoney(amountMinor: number, currency = 'INR') {
  const formatter = getMoneyFormatter(currency);
  const fractionDigits = getMinorUnitPlaces(formatter);
  return formatter.format(amountMinor / (10 ** fractionDigits)).replace(/\.0+$/, '');
}

export function formatExpenseDate(occurredOn: string) {
  return date.format(new Date(`${occurredOn}T00:00:00Z`));
}

export function formatBudgetMonth(period: string) {
  return month.format(new Date(`${period}-01T00:00:00Z`));
}
