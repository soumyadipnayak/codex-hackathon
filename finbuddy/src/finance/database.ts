import type { SQLiteDatabase } from 'expo-sqlite';

import type { FinanceSnapshot } from '@/api/finance';

import {
  categoryIds, expenseCategories, getBudgetSummary, getLocalMonth, getMonthBudget,
  type CategorySpending, type CloudExpense, type Expense, type ExpenseCategories,
  type ExpenseCategory, type ExpenseCategoryDetails, type MonthlySpending, type StoredExpense,
} from './expenses';

export type AccountProfile = { id: string; name: string | null; email: string | null; picture: string | null };
type StoredAccount = AccountProfile & {
  budgetMonth: string;
  expectedMinor: number;
  monthlyIncomeMinor: number | null;
  currency: string | null;
  monthlySpendingJson: string;
};
type CategoryRow = ExpenseCategoryDetails & { id: ExpenseCategory };
export type ExpenseCursor = Pick<Expense, 'occurredOn' | 'id'>;
const expensePageSize = 40;
const storedExpenseColumns = `
  CAST(id AS TEXT) AS id, title, category_id AS category, amount_minor AS amountMinor,
  occurred_on AS occurredOn, currency, cloud_id AS cloudId, updated_at AS updatedAt
`;

function readExpenses(db: SQLiteDatabase, userId: string, limit: number, after?: ExpenseCursor) {
  return db.getAllAsync<StoredExpense>(`
    SELECT ${storedExpenseColumns}
    FROM expenses WHERE user_id = ? AND deleted_at IS NULL
    ${after ? 'AND (occurred_on, expenses.id) < (?, CAST(? AS INTEGER))' : ''}
    ORDER BY occurred_on DESC, expenses.id DESC
    LIMIT ?
  `, after ? [userId, after.occurredOn, after.id, limit] : [userId, limit]);
}

export async function readExpensePage(db: SQLiteDatabase, userId: string, after?: ExpenseCursor) {
  const rows = await readExpenses(db, userId, expensePageSize + 1, after);
  const expenses = rows.slice(0, expensePageSize);
  const last = expenses[expenses.length - 1];
  const nextCursor = rows.length > expensePageSize && last ? { occurredOn: last.occurredOn, id: last.id } : null;
  return { expenses, nextCursor };
}

export async function initializeFinanceDatabase(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await db.withTransactionAsync(async () => {
    const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    if (version?.user_version === 5) return;
    if (version == null || ![0, 1, 2, 3, 4].includes(version.user_version)) {
      throw new Error('Unsupported finance database version');
    }
    if (version.user_version === 0) await initializeVersionOne(db);

    if (version.user_version < 2) await db.execAsync(`
      ALTER TABLE users ADD COLUMN onboarding_complete TEXT;
      ALTER TABLE users ADD COLUMN monthly_income_minor INTEGER;
      ALTER TABLE users ADD COLUMN currency TEXT;
      ALTER TABLE users ADD COLUMN time_zone TEXT;
      ALTER TABLE users ADD COLUMN user_category TEXT;
      ALTER TABLE users ADD COLUMN monthly_spending_json TEXT NOT NULL DEFAULT '[]';
      ALTER TABLE expenses ADD COLUMN cloud_id TEXT;
      CREATE UNIQUE INDEX expenses_cloud_id ON expenses(user_id, cloud_id) WHERE cloud_id IS NOT NULL;
    `);
    if (version.user_version < 3) await db.execAsync(`
      ALTER TABLE expenses ADD COLUMN updated_at TEXT;
      ALTER TABLE expenses ADD COLUMN deleted_at TEXT;
    `);
    if (version.user_version < 4) await db.execAsync(`
      CREATE TABLE expense_outbox (
        id INTEGER PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        cloud_id TEXT NOT NULL,
        payload TEXT NOT NULL,
        retry_at INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX expense_outbox_owner ON expense_outbox(user_id, cloud_id, id);
      PRAGMA user_version = 4;
    `);
    if (version.user_version < 5) await db.execAsync(`
      CREATE TABLE income_outbox (
        user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        monthly_income_minor INTEGER NOT NULL
          CHECK (typeof(monthly_income_minor) = 'integer' AND monthly_income_minor >= 0),
        retry_at INTEGER NOT NULL DEFAULT 0
      );
      PRAGMA user_version = 5;
    `);
  });
}

async function initializeVersionOne(db: SQLiteDatabase) {
  await db.execAsync(`
    CREATE TABLE users (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT,
      email TEXT,
      picture TEXT,
      budget_month TEXT NOT NULL,
      expected_minor INTEGER NOT NULL CHECK (typeof(expected_minor) = 'integer' AND expected_minor >= 0)
    );
    CREATE TABLE categories (
      id TEXT PRIMARY KEY NOT NULL,
      label TEXT NOT NULL,
      icon TEXT NOT NULL,
      color TEXT NOT NULL,
      ink TEXT NOT NULL
    );
    CREATE TABLE expenses (
      id INTEGER PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      title TEXT NOT NULL,
      amount_minor INTEGER NOT NULL CHECK (typeof(amount_minor) = 'integer' AND amount_minor > 0),
      occurred_on TEXT NOT NULL,
      currency TEXT NOT NULL
    );
    CREATE INDEX expenses_by_user_date ON expenses(user_id, occurred_on DESC, id DESC);
    CREATE INDEX expenses_by_category ON expenses(category_id);
  `);
  for (const id of categoryIds) {
    const { label, icon, color, ink } = expenseCategories[id];
    await db.runAsync('INSERT INTO categories (id, label, icon, color, ink) VALUES (?, ?, ?, ?, ?)',
      id, label, icon, color, ink);
  }
}

async function saveAccountProfile(db: SQLiteDatabase, account: AccountProfile) {
  // An empty budget month represents no saved forecast in the existing schema.
  await db.runAsync(`
    INSERT INTO users (id, name, email, picture, budget_month, expected_minor)
    VALUES (?, ?, ?, ?, '', 0)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name, email = excluded.email, picture = excluded.picture
  `, account.id, account.name, account.email, account.picture);
}

export async function readFinanceAccount(db: SQLiteDatabase, account: AccountProfile, month = getLocalMonth(new Date())) {
  await saveAccountProfile(db, account);
  const [user, categories, recentExpenses] = await Promise.all([
    db.getFirstAsync<StoredAccount>(`
      SELECT id, name, email, picture, budget_month AS budgetMonth, expected_minor AS expectedMinor,
             currency, monthly_income_minor AS monthlyIncomeMinor, monthly_spending_json AS monthlySpendingJson
      FROM users WHERE id = ?
    `, account.id),
    db.getAllAsync<CategoryRow>('SELECT id, label, icon, color, ink FROM categories'),
    readExpenses(db, account.id, 4),
  ]);
  if (!user) throw new Error('Finance account was not found');
  const [food, bills, rent, misc] = categoryIds.map((id) => categories.find((category) => category.id === id));
  if (!food || !bills || !rent || !misc) throw new Error('Finance categories are incomplete');
  const budget = getMonthBudget(month, user);
  const monthStart = `${month}-01`;
  const spending = await db.getAllAsync<CategorySpending>(`
    SELECT category_id AS id, SUM(amount_minor) AS amountMinor
    FROM expenses
    WHERE user_id = ? AND deleted_at IS NULL
      AND occurred_on >= ? AND occurred_on < date(?, '+1 month') AND currency = ?
    GROUP BY category_id
  `, account.id, monthStart, monthStart, budget.currency);
  return {
    user,
    recentExpenses,
    monthlySpending: JSON.parse(user.monthlySpendingJson) as MonthlySpending[],
    budget,
    summary: getBudgetSummary(budget, spending),
    categories: { food, bills, rent, misc } satisfies ExpenseCategories,
  };
}

let database: Promise<SQLiteDatabase> | undefined;
let accountWork: Promise<void> = Promise.resolve();

function openFinanceDatabase() {
  database ??= (async () => {
    const { openDatabaseAsync } = await import('expo-sqlite');
    const db = await openDatabaseAsync('finbuddy.db');
    try {
      await initializeFinanceDatabase(db);
    } catch (error) {
      await db.closeAsync();
      throw error;
    }
    return db;
  })().catch((error: unknown) => {
    database = undefined;
    throw error;
  });
  return database;
}

function runAccountWork<T>(operation: (db: SQLiteDatabase) => Promise<T>) {
  // Use one connection for startup transactions so foreign-key enforcement remains enabled.
  const request = accountWork.then(async () => operation(await openFinanceDatabase()));
  accountWork = request.then(() => undefined, () => undefined);
  return request;
}

export function loadFinanceAccount(account: AccountProfile, month: string) {
  return runAccountWork((db) => readFinanceAccount(db, account, month));
}

export function loadExpensePage(userId: string, after?: ExpenseCursor) {
  return runAccountWork((db) => readExpensePage(db, userId, after));
}

export function loadStoredExpense(userId: string, expenseId: string) {
  return runAccountWork((db) => db.getFirstAsync<StoredExpense>(`
    SELECT ${storedExpenseColumns} FROM expenses WHERE user_id = ? AND id = ? AND deleted_at IS NULL
  `, userId, expenseId));
}

export async function writeCloudFinanceSnapshot(
  db: SQLiteDatabase, account: AccountProfile, snapshot: FinanceSnapshot, signal: AbortSignal,
) {
  await db.withTransactionAsync(async () => {
    if (signal.aborted) throw new Error('Finance sync was cancelled');
    const existing = await db.getFirstAsync<{ onboardingComplete: string | null }>(
      'SELECT onboarding_complete AS onboardingComplete FROM users WHERE id = ?', account.id,
    );
    if (existing?.onboardingComplete &&
      Date.parse(existing.onboardingComplete) !== Date.parse(snapshot.onboardingComplete ?? '')) {
      // A new account for the same Auth0 subject starts without the previous device data.
      await db.runAsync('DELETE FROM users WHERE id = ?', account.id);
    }
    await saveAccountProfile(db, account);
    await db.runAsync(`
      UPDATE users SET onboarding_complete = ?,
        monthly_income_minor = CASE
          WHEN EXISTS (SELECT 1 FROM income_outbox WHERE user_id = ?) THEN monthly_income_minor
          ELSE ?
        END,
        currency = ?, time_zone = ?, user_category = ?, monthly_spending_json = ?
      WHERE id = ?
    `, snapshot.onboardingComplete, account.id, snapshot.monthlyIncomeMinor, snapshot.currency,
    snapshot.timeZone, snapshot.userCategory, JSON.stringify(snapshot.monthlySpending), account.id);
    // Older device-only expenses have no cloud ID and survive a successful sync.
    await db.runAsync(`
      DELETE FROM expenses WHERE user_id = ? AND cloud_id IS NOT NULL
      AND cloud_id NOT IN (SELECT cloud_id FROM expense_outbox WHERE user_id = ?)
      AND cloud_id NOT IN (SELECT value FROM json_each(?))
    `, account.id, account.id, JSON.stringify(snapshot.expenses.map((expense) => expense.id)));
    if (snapshot.expenses.length > 0) {
      const statement = await db.prepareAsync(`
        INSERT INTO expenses (
          user_id, cloud_id, title, category_id, amount_minor, occurred_on, currency, updated_at, deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, cloud_id) WHERE cloud_id IS NOT NULL DO UPDATE SET
          title = excluded.title, category_id = excluded.category_id, amount_minor = excluded.amount_minor,
          occurred_on = excluded.occurred_on, currency = excluded.currency,
          updated_at = excluded.updated_at, deleted_at = excluded.deleted_at
        WHERE NOT EXISTS (
          SELECT 1 FROM expense_outbox WHERE user_id = excluded.user_id AND cloud_id = excluded.cloud_id
        )
      `);
      try {
        for (const expense of snapshot.expenses) {
          if (signal.aborted) throw new Error('Finance sync was cancelled');
          await statement.executeAsync(
            account.id, expense.id, expense.title, expense.category, expense.amountMinor, expense.occurredOn,
            expense.currency, expense.updatedAt, expense.deletedAt,
          );
        }
      } finally {
        await statement.finalizeAsync();
      }
    }
    if (signal.aborted) throw new Error('Finance sync was cancelled');
  });

  const saved = await db.getFirstAsync<{ onboarded: number }>(
    'SELECT onboarding_complete IS NOT NULL AS onboarded FROM users WHERE id = ?', account.id,
  );
  if (!saved) throw new Error('Finance account was not saved');
  return saved.onboarded === 1;
}

export function saveCloudFinanceSnapshot(account: AccountProfile, snapshot: FinanceSnapshot, signal: AbortSignal) {
  return runAccountWork((db) => writeCloudFinanceSnapshot(db, account, snapshot, signal));
}

export function createExpenseId() {
  return runAccountWork(async (db) => {
    const result = await db.getFirstAsync<{ id: string }>(`
      SELECT lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
        substr(hex(randomblob(2)), 2) || '-' || substr('89ab', (random() & 3) + 1, 1) ||
        substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))) AS id
    `);
    if (!result) throw new Error('Expense ID is unavailable');
    return result.id;
  });
}

async function upsertCloudExpense(db: SQLiteDatabase, userId: string, expense: CloudExpense) {
  await db.runAsync(`
      INSERT INTO expenses (
        user_id, cloud_id, title, category_id, amount_minor, occurred_on, currency, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, cloud_id) WHERE cloud_id IS NOT NULL DO UPDATE SET
        title = excluded.title, category_id = excluded.category_id, amount_minor = excluded.amount_minor,
        occurred_on = excluded.occurred_on, currency = excluded.currency,
        updated_at = excluded.updated_at, deleted_at = excluded.deleted_at
  `, userId, expense.id, expense.title, expense.category, expense.amountMinor, expense.occurredOn,
  expense.currency, expense.updatedAt, expense.deletedAt);
}

export type ExpenseMutation = { kind: 'create' | 'edit' | 'delete'; expense: Expense };

export function queueExpenseMutation(userId: string, mutation: ExpenseMutation, signal: AbortSignal) {
  return runAccountWork((db) => db.withTransactionAsync(async () => {
    if (signal.aborted) throw new Error('Expense save was cancelled');
    const now = new Date().toISOString();
    const { expense, kind } = mutation;
    if (kind === 'create') {
      await upsertCloudExpense(db, userId, { ...expense, updatedAt: now, deletedAt: null });
    } else {
      const result = await db.runAsync(`
        UPDATE expenses SET title = ?, category_id = ?, amount_minor = ?, occurred_on = ?,
          updated_at = ?, deleted_at = ?
        WHERE user_id = ? AND cloud_id = ? AND deleted_at IS NULL
      `, expense.title, expense.category, expense.amountMinor, expense.occurredOn,
      now, kind === 'delete' ? now : null, userId, expense.id);
      if (!result.changes) throw new Error('Expense was not found');
    }
    await db.runAsync('INSERT INTO expense_outbox (user_id, cloud_id, payload) VALUES (?, ?, ?)',
      userId, expense.id, JSON.stringify(mutation));
  }));
}

export function readExpenseMutation(userId: string) {
  return runAccountWork(async (db) => {
    const row = await db.getFirstAsync<{ id: number; payload: string }>(`
      SELECT job.id, job.payload FROM expense_outbox job
      WHERE job.user_id = ? AND job.retry_at <= ? AND NOT EXISTS (
        SELECT 1 FROM expense_outbox earlier
        WHERE earlier.user_id = job.user_id AND earlier.cloud_id = job.cloud_id AND earlier.id < job.id
      ) ORDER BY job.id LIMIT 1
    `, userId, Date.now());
    return row && { id: row.id, mutation: JSON.parse(row.payload) as ExpenseMutation };
  });
}

export function deferExpenseMutation(userId: string, jobId: number) {
  return runAccountWork((db) => db.runAsync('UPDATE expense_outbox SET retry_at = ? WHERE user_id = ? AND id = ?',
    Date.now() + 60_000, userId, jobId));
}

export function confirmExpenseMutation(userId: string, jobId: number, expense: CloudExpense, signal: AbortSignal) {
  return runAccountWork((db) => db.withTransactionAsync(async () => {
    if (signal.aborted) return;
    await db.runAsync('DELETE FROM expense_outbox WHERE user_id = ? AND id = ?', userId, jobId);
    const pending = await db.getFirstAsync('SELECT 1 FROM expense_outbox WHERE user_id = ? AND cloud_id = ?',
      userId, expense.id);
    if (!pending) await upsertCloudExpense(db, userId, expense);
  }));
}

export function loadOfflineAccount(userId: string) {
  return runAccountWork((db) => db.getFirstAsync<{ currency: string | null; monthlyIncomeMinor: number | null }>(`
    SELECT currency, monthly_income_minor AS monthlyIncomeMinor FROM users
    WHERE id = ? AND onboarding_complete IS NOT NULL
  `, userId));
}

export function saveMonthlyIncome(userId: string, monthlyIncomeMinor: number, signal: AbortSignal) {
  return runAccountWork((db) => db.withTransactionAsync(async () => {
    if (signal.aborted) throw new Error('Monthly income update was cancelled');
    if (!Number.isSafeInteger(monthlyIncomeMinor) || monthlyIncomeMinor < 0) {
      throw new Error('Monthly income must be a non-negative amount in minor units');
    }
    const result = await db.runAsync(`
      UPDATE users SET monthly_income_minor = ?
      WHERE id = ? AND onboarding_complete IS NOT NULL
    `, monthlyIncomeMinor, userId);
    if (!result.changes) throw new Error('Finance account was not found');
    await db.runAsync(`
      INSERT INTO income_outbox (user_id, monthly_income_minor) VALUES (?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        monthly_income_minor = excluded.monthly_income_minor, retry_at = 0
    `, userId, monthlyIncomeMinor);
    if (signal.aborted) throw new Error('Monthly income update was cancelled');
  }));
}

export function readIncomeMutation(userId: string) {
  return runAccountWork((db) => db.getFirstAsync<{ monthlyIncomeMinor: number }>(`
    SELECT monthly_income_minor AS monthlyIncomeMinor FROM income_outbox
    WHERE user_id = ? AND retry_at <= ?
  `, userId, Date.now()));
}

export function deferIncomeMutation(userId: string, monthlyIncomeMinor: number) {
  return runAccountWork((db) => db.runAsync(`
    UPDATE income_outbox SET retry_at = ?
    WHERE user_id = ? AND monthly_income_minor = ?
  `, Date.now() + 60_000, userId, monthlyIncomeMinor));
}

export function confirmIncomeMutation(userId: string, monthlyIncomeMinor: number, signal: AbortSignal) {
  return runAccountWork((db) => db.withTransactionAsync(async () => {
    if (signal.aborted) return;
    await db.runAsync(`
      DELETE FROM income_outbox WHERE user_id = ? AND monthly_income_minor = ?
    `, userId, monthlyIncomeMinor);
  }));
}

export function deleteLocalFinanceAccount(userId: string) {
  return runAccountWork((db) => db.runAsync('DELETE FROM users WHERE id = ?', userId));
}

export function updateDeviceExpense(userId: string, expense: Expense, signal: AbortSignal) {
  return runAccountWork(async (db) => {
    if (signal.aborted) throw new Error('Expense save was cancelled');
    const result = await db.runAsync(`
      UPDATE expenses SET title = ?, category_id = ?, amount_minor = ?, occurred_on = ?, updated_at = ?
      WHERE user_id = ? AND id = ? AND cloud_id IS NULL AND deleted_at IS NULL
    `, expense.title, expense.category, expense.amountMinor, expense.occurredOn,
    new Date().toISOString(), userId, expense.id);
    if (!result.changes) throw new Error('Expense was not found');
  });
}

export function deleteDeviceExpense(userId: string, expenseId: string, signal: AbortSignal) {
  return runAccountWork(async (db) => {
    if (signal.aborted) throw new Error('Expense deletion was cancelled');
    const now = new Date().toISOString();
    await db.runAsync(`
      UPDATE expenses SET deleted_at = ?, updated_at = ?
      WHERE user_id = ? AND id = ? AND cloud_id IS NULL AND deleted_at IS NULL
    `, now, now, userId, expenseId);
  });
}
