import { ResponseType, makeRedirectUri } from 'expo-auth-session';
import * as Google from 'expo-auth-session/providers/google';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

import { env } from '@/src/config/env';

/**
 * Google Sign-In for the mobile build.
 *
 * The backend verifies the returned Google ID token (`POST /api/auth/google`,
 * `provider: 'google'`), so no Firebase SDK is bundled in the app.
 *
 * Setup (see GOOGLE_SIGNIN_SETUP.md):
 *  - Android: create an *Android* OAuth client for package `org.jhariawatch.app`
 *    with the signing certificate SHA-1, then set
 *    `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`. The redirect scheme is derived from
 *    that client id exactly the way Google expects it.
 *  - Fallback: set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` and whitelist
 *    `jhariawatch://oauth2redirect` on that web client.
 */

/** Never leaves `clientId` undefined: expo-auth-session throws in that case. */
const PLACEHOLDER_CLIENT_ID = '000000000000-unconfigured.apps.googleusercontent.com';

export type GoogleAuthConfig = {
  configured: boolean;
  clientId: string;
  redirectUri: string;
};

export function resolveGoogleConfig(): GoogleAuthConfig {
  const androidId = env.googleClientIds.android;
  const webId = env.googleClientIds.web;
  const iosId = env.googleClientIds.ios;

  if (Platform.OS === 'android') {
    if (androidId) {
      const reversed = androidId.replace('.apps.googleusercontent.com', '');
      return {
        configured: true,
        clientId: androidId,
        redirectUri: `com.googleusercontent.apps.${reversed}:/oauth2redirect`,
      };
    }
    if (webId) {
      return {
        configured: true,
        clientId: webId,
        redirectUri: makeRedirectUri({ scheme: 'jhariawatch', path: 'oauth2redirect' }),
      };
    }
  }

  if (Platform.OS === 'ios' && iosId) {
    const reversed = iosId.replace('.apps.googleusercontent.com', '');
    return {
      configured: true,
      clientId: iosId,
      redirectUri: `com.googleusercontent.apps.${reversed}:/oauth2redirect`,
    };
  }

  if (webId) {
    return {
      configured: true,
      clientId: webId,
      redirectUri: makeRedirectUri({ scheme: 'jhariawatch', path: 'oauth2redirect' }),
    };
  }

  return {
    configured: false,
    clientId: PLACEHOLDER_CLIENT_ID,
    redirectUri: makeRedirectUri({ scheme: 'jhariawatch', path: 'oauth2redirect' }),
  };
}

export function useGoogleSignIn({
  onIdToken,
  onError,
}: {
  onIdToken: (idToken: string) => void;
  onError: (message: string) => void;
}) {
  const config = useMemo(resolveGoogleConfig, []);
  const [busy, setBusy] = useState(false);

  const [, response, promptAsync] = Google.useIdTokenAuthRequest(
    {
      clientId: config.clientId,
      responseType: ResponseType.IdToken,
      redirectUri: config.redirectUri,
      scopes: ['openid', 'profile', 'email'],
      selectAccount: true,
    },
    { scheme: 'jhariawatch' }
  );

  useEffect(() => {
    if (!response) return;

    if (response.type === 'success') {
      const idToken = response.params?.id_token;
      if (idToken) {
        onIdToken(idToken);
      } else {
        setBusy(false);
        onError('Google did not return an identity token. Please try again.');
      }
      return;
    }

    if (response.type === 'error') {
      setBusy(false);
      onError(response.error?.message ?? 'Google Sign-In failed. Please try again.');
      return;
    }

    if (response.type === 'dismiss' || response.type === 'cancel') {
      setBusy(false);
    }
  }, [onError, onIdToken, response]);

  const signIn = useCallback(async () => {
    if (!config.configured) {
      onError('Google Sign-In is not configured in this build yet.');
      return;
    }
    setBusy(true);
    try {
      await promptAsync();
    } catch (error) {
      setBusy(false);
      onError(
        error instanceof Error ? error.message : 'Google Sign-In could not be started.'
      );
    }
  }, [config.configured, onError, promptAsync]);

  return { configured: config.configured, busy, signIn, redirectUri: config.redirectUri };
}
