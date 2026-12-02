import { Platform, TurboModuleRegistry } from 'react-native';

type Auth0Sdk = typeof import('react-native-auth0');

// Auth0 enforces native registration at import time, including when Router loads routes eagerly.
function loadAuth0(): Auth0Sdk | null {
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') return null;
  if (!TurboModuleRegistry.get('A0Auth0')) return null;

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('react-native-auth0') as Auth0Sdk;
}

export const auth0Sdk = loadAuth0();

export const useAuth0 = auth0Sdk?.useAuth0 ?? function useUnavailableAuth0(): never {
  throw new Error('Auth0 requires a FinBuddy development build with the native SDK.');
};
