import { useRef, useState } from 'react';

import { auth0Sdk } from '@/auth/sdk';

export function useAuthAction(action: () => Promise<unknown>, failureMessage: string) {
  const inFlight = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function run() {
    if (inFlight.current) return;

    inFlight.current = true;
    setPending(true);
    setError(undefined);
    try {
      await action();
    } catch (cause) {
      const cancelled =
        auth0Sdk !== null &&
        cause instanceof auth0Sdk.WebAuthError &&
        cause.type === auth0Sdk.WebAuthErrorCodes.USER_CANCELLED;
      if (!cancelled) setError(failureMessage);
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  return { run, pending, error };
}
