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

export type MonthlyBudget = { month: string; expectedMinor: number | null; currency: string };

export function getCurrentBudget(now: Date, saved?: { budgetMonth: string; expectedMinor: number }): MonthlyBudget {
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return {
    month,
    currency: 'INR',
    expectedMinor: saved?.budgetMonth === month ? saved.expectedMinor : null,
  };
}

export function getBudgetSummary(budget: MonthlyBudget, expenses: readonly Expense[]) {
  const totals: Record<ExpenseCategory, number> = { food: 0, bills: 0, rent: 0, misc: 0 };
  let spentMinor = 0;
  for (const expense of expenses) {
    if (expense.currency !== budget.currency || expense.occurredOn.slice(0, 7) !== budget.month) {
      continue;
    }
    totals[expense.category] += expense.amountMinor;
    spentMinor += expense.amountMinor;
  }

  const remainingMinor = budget.expectedMinor === null ? null : budget.expectedMinor - spentMinor;
  return {
    spentMinor,
    remainingMinor,
    exhausted: remainingMinor !== null && remainingMinor <= 0 && (budget.expectedMinor !== 0 || spentMinor > 0),
    categories: categoryIds.map((id) => ({ id, amountMinor: totals[id] })),
  };
}

export function getGreeting(hour: number) {
  if (hour >= 5 && hour < 12) return 'Good Morning';
  if (hour >= 12 && hour < 17) return 'Good Afternoon';
  if (hour >= 17 && hour < 21) return 'Good Evening';
  return 'Good Night';
}

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const date = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const month = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export function formatMoney(amountMinor: number) {
  return money.format(amountMinor / 100).replace(/\.00$/, '');
}

export function formatExpenseDate(occurredOn: string) {
  return date.format(new Date(`${occurredOn}T00:00:00Z`));
}

export function formatBudgetMonth(period: string) {
  return month.format(new Date(`${period}-01T00:00:00Z`));
}
