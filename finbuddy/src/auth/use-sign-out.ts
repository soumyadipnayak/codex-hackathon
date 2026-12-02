import { authConfig } from '@/auth/config';
import { useAuth0 } from '@/auth/sdk';
import { useAuthAction } from '@/auth/use-auth-action';

export function useSignOut() {
  const { clearSession } = useAuth0();
  return useAuthAction(
    () => clearSession({}, { customScheme: authConfig?.scheme }),
    'Sign-out failed. Check your connection and try again.',
  );
}
