import { Platform } from 'react-native';

export const showApiConnection = __DEV__ || process.env.EXPO_PUBLIC_FINBUDDY_BUILD_PROFILE === 'alpha';
const baseUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');
const allowLocalHttp = __DEV__ && Platform.OS === 'android';
const healthCheckTimeoutMs = 5_000;
const retryDelayMs = 30_000;

export const apiConnectionConfigured =
  baseUrl?.startsWith('https://') === true || (allowLocalHttp && baseUrl?.startsWith('http://') === true);

function throwIfCancelled(signal?: AbortSignal | null) {
  if (signal?.aborted) throw new Error('FinBuddy API request was cancelled');
}

async function checkHealth(apiUrl: string, signal?: AbortSignal | null): Promise<void> {
  throwIfCancelled(signal);
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort);
  const timeout = setTimeout(abort, healthCheckTimeoutMs);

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
    signal?.removeEventListener('abort', abort);
  }
}

function waitForRetry(signal?: AbortSignal | null) {
  throwIfCancelled(signal);
  return new Promise<void>((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      reject(new Error('FinBuddy API request was cancelled'));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, retryDelayMs);
    signal?.addEventListener('abort', abort);
  });
}

async function waitForApi(onRetry?: () => void, signal?: AbortSignal | null): Promise<string> {
  if (!baseUrl || !apiConnectionConfigured) {
    throw new Error('FinBuddy API URL is missing or unsupported');
  }

  try {
    await checkHealth(baseUrl, signal);
  } catch {
    throwIfCancelled(signal);
    onRetry?.();
    await waitForRetry(signal);
    await checkHealth(baseUrl, signal);
  }

  return baseUrl;
}

export async function requestApi(
  path: `/${string}`,
  options?: RequestInit,
  onRetry?: () => void,
): Promise<Response> {
  const apiUrl = await waitForApi(onRetry, options?.signal);
  throwIfCancelled(options?.signal);
  return fetch(`${apiUrl}${path}`, options);
}

export async function checkApiConnection(onRetry?: () => void): Promise<void> {
  await waitForApi(onRetry);
}
