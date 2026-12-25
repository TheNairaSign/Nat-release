import { useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { DELETE_ACCOUNT_WORD, deleteAccount } from '../api/profile-api';
import { useSession } from '@/features/auth';
import { HttpError, useQueryClient } from '@/shared/api';
import { usePorts } from '@/shared/hooks/use-ports';
import { useTheme } from '@/shared/theme';
import { ChromeScreen, ScreenBack, Text } from '@/shared/ui';

/** What the server's deleteAccountService does; keep the two in step. */
const CONSEQUENCES = [
  'Your profile, groceries, snaps, saved places, chats, friends and notifications are deleted.',
  'Your carbon units and any AI tokens you have left are lost.',
  'Any paid plan is cancelled.',
  'If you linked a ThingsMatch account, it is deleted too.',
  'Records of drop-offs you logged may be kept.',
];

export function DeleteAccountScreen() {
  const theme = useTheme();
  const { http, navigation } = usePorts();
  const { forget } = useSession();
  const queryClient = useQueryClient();
  const [word, setWord] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const sending = useRef(false);
  const confirmed = word.trim().toUpperCase() === DELETE_ACCOUNT_WORD;
  const blocked = !confirmed || pending;

  async function onDelete() {
    if (blocked || sending.current) return;
    sending.current = true;
    setPending(true);
    setError('');
    try {
      await deleteAccount(http);
    } catch (caught) {
      setError(
        caught instanceof HttpError
          ? caught.message
          : "We couldn't reach Natcycle. Check your connection and try again.",
      );
      setPending(false);
      sending.current = false;
      return;
    }
    // The account is gone: nothing of it stays on this phone.
    await forget();
    navigation.replace('/sign-in');
    queryClient.clear();
  }

  return (
    <ChromeScreen>
      <ScreenBack onPress={() => navigation.back()} />
      <Text variant="heading">Delete account</Text>
      <Text style={{ marginTop: 8 }}>
        This permanently deletes your Natcycle account. It can&apos;t be undone.
      </Text>
      <View
        style={{
          marginTop: 16,
          padding: 16,
          gap: 10,
          borderRadius: theme.radius.lg,
          borderWidth: 1,
          borderColor: '#fecaca',
          backgroundColor: '#fef2f2',
        }}
      >
        {CONSEQUENCES.map((line) => (
          <View key={line} style={{ flexDirection: 'row', gap: 8 }}>
            <Text variant="small">•</Text>
            <Text variant="small" style={{ flex: 1 }}>
              {line}
            </Text>
          </View>
        ))}
      </View>
      <Text style={{ marginTop: 24, marginBottom: 6, fontFamily: theme.font.medium }}>
        Type {DELETE_ACCOUNT_WORD} to confirm
      </Text>
      <TextInput
        testID="delete-account-word"
        accessibilityLabel={`Type ${DELETE_ACCOUNT_WORD} to confirm`}
        value={word}
        onChangeText={setWord}
        editable={!pending}
        autoCapitalize="characters"
        autoCorrect={false}
        style={{
          padding: 12,
          borderWidth: 1,
          borderColor: theme.color.inputBorder,
          borderRadius: theme.radius.sm,
          backgroundColor: theme.color.surface,
          color: theme.color.text,
          fontFamily: theme.font.regular,
        }}
      />
      {error ? (
        <Text
          testID="delete-account-error"
          accessibilityRole="alert"
          variant="small"
          style={{ marginTop: 12, color: '#b91c1c' }}
        >
          {error}
        </Text>
      ) : null}
      <Pressable
        testID="delete-account-submit"
        accessibilityRole="button"
        accessibilityState={{ disabled: blocked, busy: pending }}
        disabled={blocked}
        onPress={() => void onDelete()}
        style={{
          marginTop: 24,
          padding: 14,
          alignItems: 'center',
          borderRadius: theme.radius.md,
          backgroundColor: '#dc2626',
          opacity: blocked ? 0.5 : 1,
        }}
      >
        <Text style={{ color: '#ffffff', fontFamily: theme.font.semibold }}>
          {pending ? 'Deleting…' : 'Delete my account'}
        </Text>
      </Pressable>
      <Pressable
        testID="delete-account-cancel"
        accessibilityRole="button"
        disabled={pending}
        onPress={() => navigation.back()}
        style={{ marginTop: 8, padding: 14, alignItems: 'center' }}
      >
        <Text style={{ fontFamily: theme.font.semibold }}>Keep my account</Text>
      </Pressable>
    </ChromeScreen>
  );
}
