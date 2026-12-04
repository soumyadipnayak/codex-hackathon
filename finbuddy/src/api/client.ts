import { Platform } from 'react-native';

export const showApiConnection = __DEV__ || process.env.EXPO_PUBLIC_FINBUDDY_BUILD_PROFILE === 'alpha';
const baseUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');
const allowLocalHttp = __DEV__ && Platform.OS === 'android';
const healthCheckTimeoutMs = 5_000;
const retryDelayMs = 30_000;

export const apiConnectionConfigured =
  baseUrl?.startsWith('https://') === true || (allowLocalHttp && baseUrl?.startsWith('http://') === true);

async function checkHealth(apiUrl: string): Promise<void> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), healthCheckTimeoutMs);

  try {
    const response = await fetch(`${apiUrl}/health`, {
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

async function waitForApi(onRetry?: () => void): Promise<string> {
  if (!baseUrl || !apiConnectionConfigured) {
    throw new Error('FinBuddy API URL is missing or unsupported');
  }

  try {
    await checkHealth(baseUrl);
  } catch {
    onRetry?.();
    await new Promise<void>((resolve) => setTimeout(resolve, retryDelayMs));
    await checkHealth(baseUrl);
  }

  return baseUrl;
}

export async function requestApi(
  path: `/${string}`,
  options?: RequestInit,
  onRetry?: () => void,
): Promise<Response> {
  const apiUrl = await waitForApi(onRetry);
  if (options?.signal?.aborted) {
    throw new Error('FinBuddy API request was cancelled');
  }
  return fetch(`${apiUrl}${path}`, options);
}

export async function checkApiConnection(onRetry?: () => void): Promise<void> {
  await waitForApi(onRetry);
}
