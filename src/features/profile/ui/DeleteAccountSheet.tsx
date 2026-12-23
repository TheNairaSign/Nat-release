import { useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';

import { DELETE_ACCOUNT_GONE, DELETE_ACCOUNT_WORD, isDeleteConfirmed } from '@/core/profile';
import { useTheme } from '@/shared/theme';
import { Text } from '@/shared/ui';
import { BottomSheet } from '@/shared/ui/BottomSheet';

export function DeleteAccountSheet({
  open,
  paying,
  onClose,
  onDelete,
}: {
  open: boolean;
  paying: boolean;
  onClose: () => void;
  onDelete: (typed: string) => Promise<string | null>;
}) {
  const theme = useTheme();
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const ready = isDeleteConfirmed(typed);

  async function remove() {
    if (!ready || busy) return;
    setBusy(true);
    setProblem(null);
    const failed = await onDelete(typed.trim());
    if (failed) {
      setProblem(failed);
      setBusy(false);
    }
  }

  return (
    <BottomSheet open={open} onClose={busy ? () => {} : onClose} testID="delete-account-sheet">
      <View style={{ paddingHorizontal: 4 }}>
        <Text style={{ fontFamily: theme.font.semibold, fontSize: 16, color: '#0f172a' }}>
          Delete your account?
        </Text>
        <Text variant="small" muted style={{ marginTop: 4 }}>
          This can&apos;t be undone. These are deleted for good:
        </Text>
        <View style={{ marginTop: 12, gap: 6 }}>
          {DELETE_ACCOUNT_GONE.map((line) => (
            <View key={line} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
              <View
                style={{
                  marginTop: 7,
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: '#f87171',
                }}
              />
              <Text style={{ flex: 1, fontSize: 14, color: '#334155' }}>{line}</Text>
            </View>
          ))}
        </View>
        <Text variant="caption" muted style={{ marginTop: 12 }}>
          Drop-offs you logged stay in recycling totals without your name.
          {paying ? " Your paid token plan stops today and won't be charged again." : ''}
        </Text>
        <Text style={{ fontFamily: theme.font.medium, fontSize: 14, color: '#1e293b', marginTop: 16 }}>
          Type {DELETE_ACCOUNT_WORD} to confirm
        </Text>
        <TextInput
          testID="delete-account-confirm"
          accessibilityLabel={`Type ${DELETE_ACCOUNT_WORD} to confirm`}
          value={typed}
          onChangeText={setTyped}
          editable={!busy}
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          style={{
            marginTop: 6,
            minHeight: 44,
            borderWidth: 1,
            borderColor: '#e2e8f0',
            borderRadius: 12,
            paddingHorizontal: 14,
            fontSize: 14,
            color: '#0f172a',
          }}
        />
        {problem ? (
          <Text testID="delete-account-problem" style={{ color: '#dc2626', fontSize: 14, marginTop: 8 }}>
            {problem}
          </Text>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
          <Pressable
            testID="delete-account-cancel"
            accessibilityRole="button"
            onPress={onClose}
            disabled={busy}
            style={{
              flex: 1,
              minHeight: 44,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: '#e2e8f0',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: busy ? 0.5 : 1,
            }}
          >
            <Text style={{ fontFamily: theme.font.medium, fontSize: 14, color: '#334155' }}>Cancel</Text>
          </Pressable>
          <Pressable
            testID="delete-account-submit"
            accessibilityRole="button"
            accessibilityState={{ disabled: !ready || busy }}
            onPress={() => void remove()}
            disabled={!ready || busy}
            style={{
              flex: 1,
              minHeight: 44,
              borderRadius: 12,
              backgroundColor: '#dc2626',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: !ready || busy ? 0.4 : 1,
            }}
          >
            {busy ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={{ fontFamily: theme.font.semibold, fontSize: 14, color: '#ffffff' }}>
                Delete account
              </Text>
            )}
          </Pressable>
        </View>
      </View>
    </BottomSheet>
  );
}
