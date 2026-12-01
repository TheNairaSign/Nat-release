import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Session } from '@/core/session';
import { readHttpErrorMessage } from '@/shared/api/errors';
import { usePorts } from '@/shared/hooks/use-ports';
import { useTheme } from '@/shared/theme';
import { Text } from '@/shared/ui';

import { socialSignIn } from '../api/auth-api';

/** Google's "G", as on its own sign-in button. */
function GoogleG({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityElementsHidden>
      <Path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <Path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <Path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <Path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </Svg>
  );
}

const MESSAGES = {
  setup: "Google sign-in isn't set up for this app yet. Use your email for now.",
  unavailable: "Google sign-in needs Google Play services, which this phone doesn't have.",
  failed: "Google sign-in didn't go through. Try again.",
} as const;

/**
 * Web's SocialSignIn: "Continue with Google" with an "or" rule, below the email form on
 * sign-in (rule above) and above it on sign-up (rule below). Shown only when this build
 * has a Google client id. Google's ID token goes to the server, which answers like an
 * email sign-in.
 */
export function GoogleSignInButton({
  onSignedIn,
  onError,
  dividerPosition = 'above',
}: {
  onSignedIn: (session: Session) => Promise<void> | void;
  onError: (message: string) => void;
  dividerPosition?: 'above' | 'below';
}) {
  const theme = useTheme();
  const { http, googleSignIn } = usePorts();
  const [busy, setBusy] = useState(false);

  if (!googleSignIn.available) return null;

  async function onPress() {
    setBusy(true);
    try {
      const result = await googleSignIn.signIn();
      if (result.type === 'cancelled') return;
      if (result.type === 'error') {
        onError(MESSAGES[result.reason]);
        return;
      }
      const session = await socialSignIn(http, {
        provider: 'google',
        idToken: result.idToken,
        firstName: result.firstName,
        lastName: result.lastName,
      });
      await onSignedIn(session);
    } catch (caught) {
      onError(readHttpErrorMessage(caught, "Sign-in didn't go through. Try again."));
    } finally {
      setBusy(false);
    }
  }

  const divider = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginVertical: 20,
      }}
    >
      <View style={{ flex: 1, height: 1, backgroundColor: '#E2E8F0' }} />
      <Text style={{ fontSize: 13, color: '#94A3B8' }}>or</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: '#E2E8F0' }} />
    </View>
  );

  // Google's own button: outline, large, pill, "Continue with Google".
  const button = (
    <Pressable
      testID="auth-google"
      accessibilityRole="button"
      accessibilityLabel="Continue with Google"
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={() => void onPress()}
      style={({ pressed }) => ({
        height: 44,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: '#DADCE0',
        backgroundColor: pressed ? '#F8FAFC' : '#FFFFFF',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        opacity: busy ? 0.6 : 1,
      })}
    >
      {busy ? <ActivityIndicator size="small" color="#3C4043" /> : <GoogleG />}
      <Text style={{ fontSize: 14, fontFamily: theme.font.medium, color: '#3C4043' }}>
        Continue with Google
      </Text>
    </Pressable>
  );

  return (
    <View>
      {dividerPosition === 'above' ? divider : null}
      {button}
      {dividerPosition === 'below' ? divider : null}
    </View>
  );
}
