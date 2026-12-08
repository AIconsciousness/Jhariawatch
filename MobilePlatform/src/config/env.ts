import Constants from 'expo-constants';

const configuredApiUrl =
  Constants.expoConfig?.extra?.apiUrl ??
  process.env.EXPO_PUBLIC_API_URL;

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string | undefined>;

/**
 * Google Sign-In needs an OAuth client ID for each platform. They are optional
 * at build time: when they are missing the Google button stays visible but
 * explains how to finish the setup instead of failing with a network error.
 */
const googleClientIds = {
  web: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? extra.googleWebClientId,
  android: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ?? extra.googleAndroidClientId,
  ios: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? extra.googleIosClientId,
};

export const env = {
  apiUrl: configuredApiUrl || 'https://jhariyawatch-backend.onrender.com/api',
  appName: 'JhariaWatch',
  /** Public website — used for printable receipts and policy pages. */
  webUrl:
    (process.env.EXPO_PUBLIC_WEB_URL ?? extra.webUrl ?? 'https://jhariawatch.chakravega.com').replace(/\/+$/, ''),
  googleClientIds,
  googleConfigured: Boolean(googleClientIds.web || googleClientIds.android),
};

