import Constants from 'expo-constants';

type AuthConfig = { domain: string; clientId: string; scheme: string };

export const authConfig = Constants.expoConfig?.extra?.auth0 as AuthConfig | undefined;
export const authApiAudience = process.env.EXPO_PUBLIC_AUTH0_AUDIENCE?.trim() || undefined;
