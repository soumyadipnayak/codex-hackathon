import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { Platform, useColorScheme } from 'react-native';

import { authConfig } from '@/auth/config';
import { auth0Sdk, useAuth0 } from '@/auth/sdk';
import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthScreen } from '@/components/auth-screen';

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

  const signedIn = Boolean(user?.sub);
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(app)" />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack.Protected>
    </Stack>
  );
}
