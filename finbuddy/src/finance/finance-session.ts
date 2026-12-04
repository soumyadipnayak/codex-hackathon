import { createContext, useContext, useEffect, useRef, useState } from 'react';

import { downloadFinanceSnapshot, FinanceApiError, type OnboardingInput } from '@/api/finance';
import { authApiAudience } from '@/auth/config';
import { useAuth0 } from '@/auth/sdk';

import { saveCloudFinanceSnapshot, type AccountProfile } from './database';

type SessionState = { status: 'syncing' | 'onboarding' | 'ready' } | { status: 'error'; message: string };
type SubmitOnboarding = (input: OnboardingInput) => Promise<void>;
export const OnboardingContext = createContext<SubmitOnboarding | null>(null);

export function useSubmitOnboarding() {
  const submit = useContext(OnboardingContext);
  if (!submit) throw new Error('Onboarding requires a finance session');
  return submit;
}

export function useFinanceSession(account: AccountProfile) {
  const { getCredentials } = useAuth0();
  const [state, setState] = useState<SessionState>({ status: 'syncing' });
  const [attempt, setAttempt] = useState(0);
  const session = useRef<AbortController | null>(null);
  const { id, name, email, picture } = account;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    session.current = controller;
    async function load() {
      const token = await financeAccessToken(getCredentials);
      const snapshot = await downloadFinanceSnapshot(token, signal);
      const onboarded = await saveCloudFinanceSnapshot({ id, name, email, picture }, snapshot, signal);
      if (!signal.aborted) setState({ status: onboarded ? 'ready' : 'onboarding' });
    }
    void load().catch((error: unknown) => {
      if (!signal.aborted) setState({
        status: 'error', message: financeErrorMessage(error, 'FinBuddy couldn’t sync your account. Try again.'),
      });
    });
    return () => controller.abort();
  }, [id, name, email, picture, getCredentials, attempt]);

  async function submitOnboarding(input: OnboardingInput) {
    const signal = session.current?.signal;
    if (!signal || signal.aborted) throw new Error('Finance session is unavailable');
    const token = await financeAccessToken(getCredentials);
    const snapshot = await downloadFinanceSnapshot(token, signal, input);
    const onboarded = await saveCloudFinanceSnapshot(account, snapshot, signal);
    if (onboarded && !signal.aborted) setState({ status: 'ready' });
  }

  function retry() {
    setState({ status: 'syncing' });
    setAttempt((previous) => previous + 1);
  }

  return { state, retry, submitOnboarding };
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
