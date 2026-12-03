import { Platform } from 'react-native';

export const showApiConnection = __DEV__ || process.env.EXPO_PUBLIC_FINBUDDY_BUILD_PROFILE === 'alpha';
const baseUrl = showApiConnection ? process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '') : undefined;
const allowLocalHttp = __DEV__ && Platform.OS === 'android';

export const apiConnectionConfigured =
  baseUrl?.startsWith('https://') === true || (allowLocalHttp && baseUrl?.startsWith('http://') === true);

export async function checkApiConnection(): Promise<void> {
  if (!baseUrl || !apiConnectionConfigured) {
    throw new Error('FinBuddy API URL is missing or unsupported');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`${baseUrl}/health`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`FinBuddy API health check returned HTTP ${response.status}`);
    }
    const health: { status?: string } | null = await response.json();
    if (health?.status !== 'ok') {
      throw new Error('FinBuddy API returned an unexpected health response');
    }
  } finally {
    clearTimeout(timeout);
  }
}
