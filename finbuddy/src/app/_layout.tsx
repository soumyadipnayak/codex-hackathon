import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { Platform, useColorScheme } from 'react-native';

import { authConfig } from '@/auth/config';
import { getDisplayName } from '@/auth/profile';
import { auth0Sdk, useAuth0 } from '@/auth/sdk';
import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthScreen } from '@/components/auth-screen';
import type { AccountProfile } from '@/finance/database';
import { FinanceStatus } from '@/finance/finance-provider';
import { FinanceActionsContext, useFinanceSession } from '@/finance/finance-session';
import { ProfileScreen } from '@/components/profile-screen';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <AuthEntry />
    </ThemeProvider>
  );
}

function AuthEntry() {
  if (Platform.OS === 'web') {
    return <AuthScreen message="Open FinBuddy in the mobile app to sign in." />;
  }

  if (!auth0Sdk) {
    return <AuthScreen message="Open a FinBuddy development build with Auth0 to sign in." />;
  }

  if (!authConfig) {
    return <AuthScreen message="Set the Auth0 domain and client ID to enable sign-in." />;
  }

  const { Auth0Provider } = auth0Sdk;
  return (
    <Auth0Provider domain={authConfig.domain} clientId={authConfig.clientId}>
      <ProtectedRoutes />
    </Auth0Provider>
  );
}

function ProtectedRoutes() {
  const { isLoading, user } = useAuth0();

  if (isLoading) {
    return <AuthScreen message="Checking your session…" loading />;
  }

  if (user?.sub) {
    const account = {
      id: user.sub,
      name: getDisplayName(user) ?? null,
      email: user.email?.trim() || null,
      picture: user.picture?.trim() || null,
    };
    return <SignedInRoutes key={account.id} account={account} />;
  }
  return <AccountRoutes status="signed-out" />;
}

function SignedInRoutes({ account }: { account: AccountProfile }) {
  const { state, retry, actions } = useFinanceSession(account);
  if (state.status === 'syncing' || state.status === 'error') {
    return <FinanceStatus
      message={state.status === 'error' ? state.message : 'Syncing your FinBuddy account…'}
      error={state.status === 'error'}
      retry={retry}
    />;
  }
  return (
    <FinanceActionsContext.Provider value={actions}>
      {state.status === 'deletion' ? <ProfileScreen recovery /> : <AccountRoutes status={state.status} />}
    </FinanceActionsContext.Provider>
  );
}

function AccountRoutes({ status }: { status: 'signed-out' | 'onboarding' | 'ready' }) {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={status === 'signed-out'}>
        <Stack.Screen name="login" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'onboarding'}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'ready'}>
        <Stack.Screen name="(app)" />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="profile" options={{ title: 'Profile' }} />
        <Stack.Screen name="add-expense" options={{ presentation: 'modal', title: 'Add expense' }} />
      </Stack.Protected>
    </Stack>
  );
}
