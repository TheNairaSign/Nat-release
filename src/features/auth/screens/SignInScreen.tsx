import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View, useWindowDimensions } from 'react-native';

import { PENDING_DIVA_KEY, pendingDivaQuestion } from '@/core/ai';
import { PENDING_DROPOFF_KEY } from '@/core/dropoff';
import type { Session } from '@/core/session';
import { signIn } from '../api/auth-api';
import { useSession } from '../hooks/use-session';
import {
  AuthErrorBanner,
  AuthFieldCard,
  AuthHairline,
  AuthPage,
  AuthScreenPrompt,
  AuthSplitCta,
  AuthTextField,
  AuthTextLink,
  GoogleSignInButton,
  PasswordVisibilityToggle,
  ThingsMatchLink,
} from '../ui';
import { readHttpErrorMessage } from '@/shared/api/errors';
import { SAVED_LOGIN_KEY } from '@/shared/config/constants';
import { usePorts } from '@/shared/hooks/use-ports';
import { useTheme } from '@/shared/theme';
import { BrandIllustration, BrandLogo, Text } from '@/shared/ui';

/**
 * SAVED_LOGIN_KEY: the last email sign-in, filled in next time: the email always, the password too when
 * "Remember me" was on. Kept in SecureStore (the phone's keychain), as the session is:
 * Android's own password manager didn't offer to save it (Bamidele, Dec 6).
 */
type SavedLogin = { email: string; password?: string };

function readSavedLogin(raw: string | null): SavedLogin | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<SavedLogin>;
    if (typeof value.email !== 'string' || !value.email) return null;
    return {
      email: value.email,
      ...(typeof value.password === 'string' && value.password ? { password: value.password } : {}),
    };
  } catch {
    return null;
  }
}

export function SignInScreen({
  redirectTo = '/home',
}: {
  redirectTo?: string;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { height } = useWindowDimensions();
  const { http, navigation, kv, secureStore } = usePorts();
  const { persist } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [remember, setRemember] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void secureStore
      .get(SAVED_LOGIN_KEY)
      .catch(() => null)
      .then((raw) => {
        const saved = readSavedLogin(raw);
        if (cancelled || !saved) return;
        setEmail((current) => current || saved.email);
        if (saved.password) setPassword((current) => current || saved.password!);
        else setRemember(false);
      });
    return () => {
      cancelled = true;
    };
  }, [secureStore]);

  const illustrationHeight = Math.min(
    height * theme.layout.illustrationVh,
    theme.layout.illustrationMaxHeight,
  );

  /** Email or Google: keep the session, then a pending drop-off or where they were going. */
  async function signedIn(session: Session) {
    await persist(session);
    const pendingHref = await kv.get<string>(PENDING_DROPOFF_KEY);
    if (typeof pendingHref === 'string' && pendingHref.length > 0) {
      await kv.remove(PENDING_DROPOFF_KEY);
      navigation.replace(pendingHref);
    } else {
      const divaWaiting = pendingDivaQuestion(await kv.get<unknown>(PENDING_DIVA_KEY).catch(() => null));
      navigation.replace(divaWaiting ? '/ai' : redirectTo);
    }
  }

  async function onSignIn() {
    if (!email.trim() || !password) {
      setError(t('signInFailed'));
      return;
    }
    setPending(true);
    setError('');
    try {
      const session = await signIn(http, email.trim(), password);
      const saved: SavedLogin = remember ? { email: email.trim(), password } : { email: email.trim() };
      await secureStore.set(SAVED_LOGIN_KEY, JSON.stringify(saved)).catch(() => undefined);
      await signedIn(session);
    } catch (caught) {
      setError(readHttpErrorMessage(caught, t('signInFailed')));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthPage>
      <BrandLogo
        style={{ alignSelf: 'center', marginBottom: theme.space[5] }}
      />
      <BrandIllustration
        height={illustrationHeight}
        style={{
          alignSelf: 'center',
          marginBottom: theme.layout.illustrationMarginBottom,
        }}
      />
      <Text
        variant="heading"
        style={{
          textAlign: 'center',
          letterSpacing: -0.55,
          marginBottom: theme.space[5],
        }}
      >
        {t('welcomeBack')}
      </Text>

      {error ? (
        <AuthErrorBanner message={error} onDismiss={() => setError('')} />
      ) : null}

      <View style={{ gap: theme.space[4] }}>
        <AuthFieldCard>
          <AuthTextField
            testID="sign-in-email"
            placeholder={t('emailPlaceholder')}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            value={email}
            onChangeText={setEmail}
          />
          <AuthHairline />
          <View style={{ justifyContent: 'center' }}>
            <AuthTextField
              testID="sign-in-password"
              placeholder={t('passwordPlaceholder')}
              autoCapitalize="none"
              autoComplete="password"
              textContentType="password"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              style={{ paddingRight: 44 }}
            />
            <PasswordVisibilityToggle
              visible={showPassword}
              onToggle={() => setShowPassword((visible) => !visible)}
              hideLabel={t('hidePassword')}
              showLabel={t('showPassword')}
            />
          </View>
        </AuthFieldCard>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable
            testID="sign-in-remember"
            accessibilityRole="checkbox"
            accessibilityState={{ checked: remember }}
            onPress={() => setRemember((value) => !value)}
            hitSlop={8}
            style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[2], paddingHorizontal: 4 }}
          >
            <View
              style={{
                width: 18,
                height: 18,
                borderRadius: 4,
                borderWidth: 1.5,
                borderColor: remember ? theme.color.accent : theme.color.inputBorder,
                backgroundColor: remember ? theme.color.accent : theme.color.surface,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {remember ? (
                <Text style={{ color: theme.color.accentText, fontSize: 11 }}>✓</Text>
              ) : null}
            </View>
            <Text variant="small" muted>
              Remember me
            </Text>
          </Pressable>
          <AuthTextLink
            label={t('forgotPassword')}
            onPress={() => navigation.navigate('/forgot-password')}
          />
        </View>

        <AuthSplitCta
          secondary={{
            label: t('browseAsGuest'),
            onPress: () => navigation.replace('/guest/dashboard'),
            testID: 'sign-in-guest',
          }}
          primary={{
            label: pending ? t('signingIn') : t('signIn'),
            onPress: () => void onSignIn(),
            testID: 'sign-in-submit',
            disabled: pending,
          }}
        />
      </View>

      <GoogleSignInButton onSignedIn={signedIn} onError={setError} />

      <AuthScreenPrompt
        prompt={t('noAccount')}
        actionLabel={t('signUp')}
        onPress={() => navigation.navigate('/sign-up')}
      />
      <ThingsMatchLink label={t('openThingsMatch')} />
    </AuthPage>
  );
}
