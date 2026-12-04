import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { loadExpensePage, type ExpenseCursor } from './database';
import type { StoredExpense } from './expenses';

type HistoryState = {
  expenses: StoredExpense[];
  status: 'loading' | 'ready' | 'error';
  hasMore: boolean;
};

// The account-keyed FinanceProvider remounts this history on account changes.
export function useExpenseHistory(userId: string) {
  const focused = useIsFocused();
  // Undefined starts at the newest expense. Null means the history is exhausted.
  const cursor = useRef<ExpenseCursor | null | undefined>(undefined);
  const inFlight = useRef(false);
  const [state, setState] = useState<HistoryState>({ expenses: [], status: 'loading', hasMore: true });

  const loadNext = useCallback(async () => {
    if (!focused || inFlight.current || cursor.current === null) return;
    inFlight.current = true;
    setState((previous) => ({ ...previous, status: 'loading' }));
    try {
      const page = await loadExpensePage(userId, cursor.current);
      cursor.current = page.nextCursor;
      setState((previous) => ({
        expenses: [...previous.expenses, ...page.expenses],
        status: 'ready',
        hasMore: page.nextCursor !== null,
      }));
    } catch {
      setState((previous) => ({ ...previous, status: 'error' }));
    } finally {
      inFlight.current = false;
    }
  }, [focused, userId]);

  useEffect(() => {
    if (focused && cursor.current === undefined) void loadNext();
  }, [focused, loadNext]);

  return { ...state, loadNext };
}
