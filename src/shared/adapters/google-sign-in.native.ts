import { Platform } from 'react-native';

import type { GoogleSignIn, GoogleSignInResult } from '@/shared/ports/google-sign-in';

type Module = typeof import('@react-native-google-signin/google-signin');

/**
 * Google's own sign-in sheet is a native module that only a development or store build
 * has; Expo Go doesn't, so it is loaded lazily and its absence reads as "not available".
 */
function load(): Module | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('@react-native-google-signin/google-signin') as Module;
  } catch {
    return null;
  }
}

/** Google's code for an app it doesn't recognise (package or certificate not registered). */
const DEVELOPER_ERROR = '10';

/**
 * "Continue with Google" through the phone's own Google account sheet. The ID token is
 * issued for the web client id (`webClientId`), the audience the server already accepts
 * from web; Google matches the app itself by its package name and signing certificate.
 */
export function createGoogleSignIn(webClientId: string | null): GoogleSignIn {
  // iOS also needs its own client and URL scheme (the library's config plugin, which
  // needs an `iosUrlScheme`); Google's iOS SDK crashes without them. Until NatCycle has an
  // iOS client, the button is Android only.
  const lib = Platform.OS === 'android' && webClientId ? load() : null;
  let configured = false;

  return {
    available: lib !== null,
    async signIn(): Promise<GoogleSignInResult> {
      if (!lib || !webClientId) return { type: 'error', reason: 'failed' };
      const { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } = lib;
      if (!configured) {
        GoogleSignin.configure({ webClientId });
        configured = true;
      }
      try {
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
        // Always offer the account picker, not the last account silently.
        await GoogleSignin.signOut().catch(() => null);
        const response = await GoogleSignin.signIn();
        if (!isSuccessResponse(response)) return { type: 'cancelled' };
        const { idToken, user } = response.data;
        if (!idToken) return { type: 'error', reason: 'setup' };
        return {
          type: 'success',
          idToken,
          firstName: user.givenName ?? undefined,
          lastName: user.familyName ?? undefined,
        };
      } catch (error) {
        if (isErrorWithCode(error)) {
          if (error.code === statusCodes.SIGN_IN_CANCELLED) return { type: 'cancelled' };
          if (error.code === statusCodes.IN_PROGRESS) return { type: 'cancelled' };
          if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
            return { type: 'error', reason: 'unavailable' };
          }
          if (String(error.code) === DEVELOPER_ERROR) return { type: 'error', reason: 'setup' };
        }
        return { type: 'error', reason: 'failed' };
      }
    },
  };
}
