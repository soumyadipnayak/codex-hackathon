import { authApiAudience, authConfig } from '@/auth/config';
import { useAuth0 } from '@/auth/sdk';
import { useAuthAction } from '@/auth/use-auth-action';
import { AuthScreen } from '@/components/auth-screen';

export default function LoginScreen() {
  const { authorize } = useAuth0();
  const signIn = useAuthAction(
    () => authorize(
      {
        scope: 'openid profile email',
        audience: authApiAudience,
        additionalParameters: { prompt: 'login' },
      },
      { customScheme: authConfig?.scheme },
    ),
    'Sign-in failed. Check your connection and try again.',
  );

  return (
    <AuthScreen
      title="Welcome to FinBuddy"
      message="Your browser will open for sign-in. You’ll return to FinBuddy when you’re done."
      signIn={signIn}
    />
  );
}
