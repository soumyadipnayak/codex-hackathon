import type { SQLiteDatabase } from 'expo-sqlite';

import { categoryIds, expenseCategories, getCurrentBudget, type Expense, type ExpenseCategories, type ExpenseCategory, type ExpenseCategoryDetails } from './expenses';

export type AccountProfile = { id: string; name: string | null; email: string | null; picture: string | null };
type StoredAccount = AccountProfile & { budgetMonth: string; expectedMinor: number };
type CategoryRow = ExpenseCategoryDetails & { id: ExpenseCategory };

export async function initializeFinanceDatabase(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await db.withTransactionAsync(async () => {
    const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    if (version?.user_version === 1) return;
    if (version?.user_version !== 0) throw new Error('Unsupported finance database version');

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
    await db.execAsync('PRAGMA user_version = 1');
  });
}

export async function readFinanceAccount(db: SQLiteDatabase, account: AccountProfile, now = new Date()) {
  const budgetMonth = getCurrentBudget(now).month;
  const today = `${budgetMonth}-${String(now.getDate()).padStart(2, '0')}`;
  await db.withTransactionAsync(async () => {
    const inserted = await db.runAsync(`
      INSERT INTO users (id, name, email, picture, budget_month, expected_minor)
      VALUES (?, ?, ?, ?, ?, 3500000) ON CONFLICT(id) DO NOTHING
    `, account.id, account.name, account.email, account.picture, budgetMonth);

    if (!inserted.changes) {
      await db.runAsync('UPDATE users SET name = ?, email = ?, picture = ? WHERE id = ?',
        account.name, account.email, account.picture, account.id);
      return;
    }

    await db.runAsync(`
      WITH seed(title, category, amount, days_ago) AS (VALUES
        ('Fresh Market', 'food', 148000, 0),
        ('Internet bill', 'bills', 46000, 1),
        ('Everyday supplies', 'misc', 180000, 2),
        ('Corner Café', 'food', 68000, 3),
        ('Electricity bill', 'bills', 160000, 4),
        ('Monthly rent', 'rent', 1320000, 5),
        ('Grocery top-up', 'food', 202000, 6),
        ('Home essentials', 'misc', 120000, 7)
      )
      INSERT INTO expenses (user_id, category_id, title, amount_minor, occurred_on, currency)
      SELECT ?, category, title, amount,
             max(date(?, 'start of month'), date(?, '-' || days_ago || ' days')), 'INR'
      FROM seed ORDER BY days_ago DESC
    `, account.id, today, today);
  });

  const [user, categories, expenses] = await Promise.all([
    db.getFirstAsync<StoredAccount>(`
      SELECT id, name, email, picture, budget_month AS budgetMonth, expected_minor AS expectedMinor
      FROM users WHERE id = ?
    `, account.id),
    db.getAllAsync<CategoryRow>('SELECT id, label, icon, color, ink FROM categories'),
    db.getAllAsync<Expense>(`
      SELECT CAST(id AS TEXT) AS id, title, category_id AS category,
             amount_minor AS amountMinor, occurred_on AS occurredOn, currency
      FROM expenses WHERE user_id = ? ORDER BY occurred_on DESC, expenses.id DESC
    `, account.id),
  ]);
  if (!user) throw new Error('Finance account was not found');
  const [food, bills, rent, misc] = categoryIds.map((id) => categories.find((category) => category.id === id));
  if (!food || !bills || !rent || !misc) throw new Error('Finance categories are incomplete');
  return {
    user,
    expenses,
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

export function loadFinanceAccount(account: AccountProfile) {
  // Use one connection for startup transactions so foreign-key enforcement remains enabled.
  const request = accountWork.then(async () => readFinanceAccount(await openFinanceDatabase(), account));
  accountWork = request.then(() => undefined, () => undefined);
  return request;
}
