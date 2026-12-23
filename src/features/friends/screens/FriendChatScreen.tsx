import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { chatSuggestions, type FriendChat } from '@/core/friends';
import { useQuery, useQueryClient } from '@/shared/api';
import { readHttpErrorMessage } from '@/shared/api/errors';
import { usePorts } from '@/shared/hooks/use-ports';
import { useTheme } from '@/shared/theme';
import { ChromeScreen, Text } from '@/shared/ui';
import { ArrowRightGlyph } from '@/shared/ui/icons/featherGlyphs';
import { ChevronGlyph } from '@/shared/ui/icons/glyphs';
import { KeyboardAvoider } from '@/shared/ui/KeyboardAvoider';

import { fetchChat, friendsKeys, sendChatMessage } from '../api/friends-api';
import { ShareThumb } from '../ui/ShareThumb';

const POLL_MS = 5000;

export function FriendChatScreen({ shareId }: { shareId: string }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { http, navigation, analytics } = usePorts();
  const queryClient = useQueryClient();
  const chat = useQuery({
    queryKey: friendsKeys.chat(shareId),
    queryFn: () => fetchChat(http, shareId),
    refetchInterval: POLL_MS,
    enabled: Boolean(shareId),
  });
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const list = useRef<ScrollView>(null);
  const share = chat.data?.share ?? null;
  const messages = chat.data?.messages ?? null;
  const failed = chat.isError && !chat.data ? readHttpErrorMessage(chat.error, "This chat isn't available.") : null;

  useEffect(() => {
    analytics.track('friends_chat_view', { shareId });
  }, [analytics, shareId]);

  useEffect(() => {
    if (messages?.length) list.current?.scrollToEnd({ animated: false });
    void queryClient.invalidateQueries({ queryKey: friendsKeys.unread });
  }, [messages?.length, queryClient]);

  async function send() {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setProblem(null);
    try {
      const message = await sendChatMessage(http, shareId, text);
      if (message) {
        queryClient.setQueryData<FriendChat>(friendsKeys.chat(shareId), (current) =>
          current ? { ...current, messages: [...current.messages, message] } : current,
        );
      }
      analytics.track('friends_chat_send', { shareId });
      setDraft('');
    } catch (error) {
      setProblem(readHttpErrorMessage(error, 'Something went wrong. Try again.'));
    } finally {
      setSending(false);
    }
  }

  const suggestions = chatSuggestions(share);
  const composerBottom = theme.layout.tabBarReserve + insets.bottom + 4;

  return (
    <ChromeScreen bleed>
      <KeyboardAvoider style={{ flex: 1 }}>
        <View style={{ flex: 1, paddingHorizontal: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
            <Pressable
              testID="friend-chat-back"
              accessibilityLabel="Back"
              onPress={() => navigation.back()}
              style={{ marginLeft: -4, padding: 6 }}
            >
              <ChevronGlyph color="#1F5D20" size={20} direction="left" />
            </Pressable>
            {share ? <ShareThumb share={share} size={40} /> : null}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ fontSize: 16, fontFamily: theme.font.semibold, color: '#010B02' }}>
                {chat.data?.with?.name ?? 'Chat'}
              </Text>
              {share ? (
                <Text numberOfLines={1} style={{ fontSize: 12, color: 'rgba(30,13,42,0.6)' }}>
                  {`about ${share.name}`}
                </Text>
              ) : null}
            </View>
          </View>

          {failed ? (
            <Text testID="friend-chat-failed" style={{ marginTop: 24, textAlign: 'center', fontSize: 14, color: 'rgba(30,13,42,0.7)' }}>
              {failed}
            </Text>
          ) : null}

          <ScrollView
            ref={list}
            testID="friend-chat-messages"
            style={{ flex: 1 }}
            contentContainerStyle={{ gap: 8, paddingTop: 8, paddingBottom: composerBottom + 110 }}
            keyboardShouldPersistTaps="handled"
          >
            {messages?.length === 0 ? (
              <Text style={{ paddingVertical: 24, textAlign: 'center', fontSize: 13, color: 'rgba(30,13,42,0.6)' }}>
                Say hello and agree when and where to pass it on.
              </Text>
            ) : null}
            {messages?.map((m) => (
              <View key={m.id} style={{ flexDirection: 'row', justifyContent: m.mine ? 'flex-end' : 'flex-start' }}>
                <Text
                  testID={`friend-chat-message-${m.id}`}
                  style={{
                    maxWidth: '78%',
                    borderRadius: 18,
                    borderBottomRightRadius: m.mine ? 6 : 18,
                    borderBottomLeftRadius: m.mine ? 18 : 6,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    fontSize: 15,
                    overflow: 'hidden',
                    backgroundColor: m.mine ? '#1C1027' : '#ffffff',
                    color: m.mine ? '#ffffff' : '#010B02',
                  }}
                >
                  {m.text}
                </Text>
              </View>
            ))}
          </ScrollView>

          {!failed ? (
            <View style={{ position: 'absolute', left: 16, right: 16, bottom: composerBottom }}>
              {problem ? (
                <Text testID="friend-chat-problem" style={{ marginBottom: 6, fontSize: 13, color: '#B91C1C' }}>
                  {problem}
                </Text>
              ) : null}
              {messages?.length === 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  style={{ marginBottom: 8 }}
                  contentContainerStyle={{ gap: 8 }}
                >
                  {suggestions.map((text) => (
                    <Pressable
                      key={text}
                      testID="friend-chat-suggestion"
                      onPress={() => setDraft(text)}
                      style={{ borderRadius: 999, backgroundColor: '#EBFEB5', paddingHorizontal: 12, paddingVertical: 6 }}
                    >
                      <Text style={{ fontSize: 13, color: '#010B02' }}>{text}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: 'rgba(0,0,0,0.05)',
                  backgroundColor: '#ffffff',
                  paddingVertical: 6,
                  paddingLeft: 16,
                  paddingRight: 6,
                  boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
                }}
              >
                <TextInput
                  testID="friend-chat-input"
                  value={draft}
                  onChangeText={setDraft}
                  onSubmitEditing={() => void send()}
                  placeholder="Message"
                  placeholderTextColor="#94A3B8"
                  accessibilityLabel="Message"
                  maxLength={1000}
                  returnKeyType="send"
                  style={{ flex: 1, minWidth: 0, fontSize: 15, color: '#010B02', paddingVertical: 4 }}
                />
                <Pressable
                  testID="friend-chat-send"
                  accessibilityLabel="Send"
                  disabled={sending || !draft.trim()}
                  onPress={() => void send()}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: '#D3FD5D',
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: sending || !draft.trim() ? 0.5 : 1,
                  }}
                >
                  <ArrowRightGlyph color="#010B02" size={20} strokeWidth={3} />
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </KeyboardAvoider>
    </ChromeScreen>
  );
}
