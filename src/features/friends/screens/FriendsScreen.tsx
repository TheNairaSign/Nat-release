import { useState, type ReactNode } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import {
  canChat,
  chatWithName,
  inviteMessage,
  normalizeFriendCode,
  shareDetail,
  shareSections,
  shareTitle,
  type FriendPerson,
  type FriendShare,
} from '@/core/friends';
import { useQuery, useQueryClient } from '@/shared/api';
import { readHttpErrorMessage } from '@/shared/api/errors';
import { usePorts } from '@/shared/hooks/use-ports';
import { useTheme } from '@/shared/theme';
import { ChromeScreen, Text } from '@/shared/ui';
import { MessageCircleGlyph } from '@/shared/ui/icons/featherGlyphs';
import { ChevronGlyph } from '@/shared/ui/icons/glyphs';

import {
  addByCode,
  answerRequest,
  askByEmail,
  fetchFriendShares,
  fetchFriends,
  fetchMyShares,
  fetchUnread,
  friendsKeys,
  removeFriend,
  saveShare,
  withdrawShare,
} from '../api/friends-api';
import { ShareThumb } from '../ui/ShareThumb';

const INK = '#1E0D2A';
const MUTED = '#64748B';
const LIME = '#D3FD5D';
const GREEN = '#27591F';
const RED = '#A8353A';

function SectionTitle({ children }: { children: string }) {
  const theme = useTheme();
  return (
    <Text
      style={{
        marginTop: 24,
        marginBottom: 10,
        fontSize: 11,
        letterSpacing: 1,
        textTransform: 'uppercase',
        fontFamily: theme.font.semibold,
        color: MUTED,
      }}
    >
      {children}
    </Text>
  );
}

function Pill({
  label,
  onPress,
  testID,
  tone = 'lime',
  disabled,
}: {
  label: string;
  onPress: () => void;
  testID: string;
  tone?: 'lime' | 'plain' | 'danger';
  disabled?: boolean;
}) {
  const theme = useTheme();
  const colors = {
    lime: { bg: LIME, text: '#14361B', border: LIME },
    plain: { bg: '#FFFFFF', text: INK, border: '#E2E8F0' },
    danger: { bg: '#FFFFFF', text: RED, border: '#F3E1E2' },
  }[tone];
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={{
        borderRadius: 999,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.bg,
        paddingHorizontal: 14,
        paddingVertical: 7,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      <Text style={{ fontSize: 13, fontFamily: theme.font.bold, color: colors.text }}>{label}</Text>
    </Pressable>
  );
}

function Card({ children, testID }: { children: ReactNode; testID?: string }) {
  return (
    <View
      testID={testID}
      style={{
        borderRadius: 22,
        borderWidth: 1,
        borderColor: '#E6E6E6',
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 16,
        paddingVertical: 14,
      }}
    >
      {children}
    </View>
  );
}

const initials = (person: FriendPerson) =>
  person.name
    .split(/\s+/)
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

function Avatar({ person }: { person: FriendPerson }) {
  const theme = useTheme();
  return (
    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#F1F5EC', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 13, fontFamily: theme.font.bold, color: GREEN }}>{initials(person)}</Text>
    </View>
  );
}

function ChatButton({ share, unread, onPress }: { share: FriendShare; unread: number; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      testID={`friend-chat-open-${share.id}`}
      accessibilityRole="button"
      onPress={onPress}
      style={{
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderRadius: 999,
        backgroundColor: LIME,
        paddingHorizontal: 14,
        paddingVertical: 6,
      }}
    >
      <MessageCircleGlyph color="#010B02" size={16} />
      <Text style={{ fontSize: 13, fontFamily: theme.font.medium, color: '#010B02' }}>{`Chat with ${chatWithName(share)}`}</Text>
      {unread > 0 ? (
        <View
          testID={`friend-chat-unread-${share.id}`}
          style={{
            position: 'absolute',
            right: -6,
            top: -6,
            minWidth: 20,
            height: 20,
            borderRadius: 10,
            paddingHorizontal: 4,
            backgroundColor: '#DC3545',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: 11, color: '#ffffff' }}>{unread}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/** A friend's food or thing: what it is, how long it has, whose, and "Save this food". */
function FriendShareCard({
  share,
  busy,
  unread,
  onSave,
  onChat,
}: {
  share: FriendShare;
  busy: boolean;
  unread: number;
  onSave: () => void;
  onChat: () => void;
}) {
  const theme = useTheme();
  return (
    <Card testID={`friend-share-${share.id}`}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
      <ShareThumb share={share} />
      <View style={{ flex: 1, minWidth: 0 }}>
      <Text style={{ fontSize: 15, fontFamily: theme.font.semibold, color: INK, textTransform: 'capitalize' }}>
        {shareTitle(share)}
      </Text>
      <Text style={{ marginTop: 2, fontSize: 13, color: share.kind === 'food' ? RED : MUTED }}>
        {shareDetail(share)}
      </Text>
      <Text style={{ marginTop: 2, fontSize: 13, color: MUTED }}>From {share.owner.name}</Text>
      {share.note ? <Text style={{ marginTop: 6, fontSize: 13, color: INK }}>{share.note}</Text> : null}
      <View style={{ marginTop: 10, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        {share.savedByMe ? (
          <>
            <Text style={{ fontSize: 13, fontFamily: theme.font.semibold, color: GREEN }}>
              Saved. Arrange with {share.owner.name} to collect it.
            </Text>
            {canChat(share) ? <ChatButton share={share} unread={unread} onPress={onChat} /> : null}
          </>
        ) : (
          <Pill
            testID={`friend-share-save-${share.id}`}
            label={share.kind === 'food' ? 'Save this food' : "I'll take it"}
            onPress={onSave}
            disabled={busy}
          />
        )}
      </View>
      </View>
      </View>
    </Card>
  );
}

/** Something this person shares: who saved it, or "Stop sharing". */
function MyShareCard({
  share,
  busy,
  unread,
  onWithdraw,
  onChat,
}: {
  share: FriendShare;
  busy: boolean;
  unread: number;
  onWithdraw: () => void;
  onChat: () => void;
}) {
  const theme = useTheme();
  return (
    <Card testID={`my-share-${share.id}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <ShareThumb share={share} size={48} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontSize: 15, fontFamily: theme.font.semibold, color: INK, textTransform: 'capitalize' }}>
            {shareTitle(share)}
          </Text>
          <Text style={{ marginTop: 2, fontSize: 13, color: share.savedBy ? GREEN : MUTED }}>
            {share.savedBy
              ? `${share.savedBy.name} will ${share.kind === 'food' ? 'save' : 'take'} it`
              : `${shareDetail(share)} · waiting for a friend`}
          </Text>
          {canChat(share) ? (
            <View style={{ marginTop: 8 }}>
              <ChatButton share={share} unread={unread} onPress={onChat} />
            </View>
          ) : null}
        </View>
        {share.status === 'open' ? (
          <Pill testID={`my-share-withdraw-${share.id}`} label="Stop sharing" tone="plain" onPress={onWithdraw} disabled={busy} />
        ) : null}
      </View>
    </Card>
  );
}

/**
 * Friends (experimental, developer mode; Nov 25 meeting): what friends are sharing, the
 * food that expires soonest on top, then their other things; what you share; and your
 * friends, with a code to invite more. Food never goes to ThingsMatch: only to friends.
 */
export function FriendsScreen() {
  const theme = useTheme();
  const { http, navigation, analytics, share: shareSheet } = usePorts();
  const queryClient = useQueryClient();
  const overview = useQuery({ queryKey: friendsKeys.overview, queryFn: () => fetchFriends(http) });
  const shares = useQuery({ queryKey: friendsKeys.shares, queryFn: () => fetchFriendShares(http) });
  const mine = useQuery({ queryKey: friendsKeys.mine, queryFn: () => fetchMyShares(http) });
  const unread = useQuery({ queryKey: friendsKeys.unread, queryFn: () => fetchUnread(http) });
  const unreadFor = (id: string) => unread.data?.byShare[id] ?? 0;
  const openChat = (id: string) => {
    analytics.track('friends_chat', { shareId: id });
    navigation.navigate(`/friends/chat/${id}`);
  };
  const [entry, setEntry] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);

  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['friends'] });

  async function run(key: string, action: () => Promise<string | void>, failText: string) {
    setBusy(key);
    setMessage(null);
    try {
      const done = await action();
      if (done) setMessage({ text: done });
      refresh();
    } catch (error) {
      setMessage({ text: readHttpErrorMessage(error, failText), bad: true });
    } finally {
      setBusy(null);
    }
  }

  const add = () => {
    const value = entry.trim();
    if (!value) return;
    void run(
      'add',
      async () => {
        if (value.includes('@')) {
          const result = await askByEmail(http, value);
          setEntry('');
          if (result === 'invited') return `We emailed ${value} your code. They can add you once they join.`;
          if (result === 'friends') return 'You are friends now.';
          return 'Request sent. They will see it in their Friends.';
        }
        await addByCode(http, normalizeFriendCode(value));
        setEntry('');
        return 'Friend added.';
      },
      "Couldn't add that friend",
    );
  };

  const data = overview.data;
  const { food, things } = shareSections(shares.data ?? []);
  const loading = overview.isPending;

  return (
    <ChromeScreen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 4, paddingBottom: 4 }}>
        <Pressable
          testID="friends-back"
          accessibilityLabel="Back"
          onPress={() => navigation.back()}
          style={{ marginLeft: -8, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}
        >
          <ChevronGlyph color="#111111" size={18} direction="left" />
        </Pressable>
        <Text style={{ fontSize: 18, fontFamily: theme.font.bold, color: '#111111' }}>Friends</Text>
        <View style={{ borderRadius: 999, backgroundColor: '#F3E8FF', paddingHorizontal: 8, paddingVertical: 2 }}>
          <Text style={{ fontSize: 11, fontFamily: theme.font.semibold, color: '#6B21A8' }}>Experimental</Text>
        </View>
      </View>
      <Text style={{ fontSize: 13, color: MUTED }}>
        Share food before it expires, and things you no longer need, with friends you trust.
      </Text>

      {message ? (
        <Pressable onPress={() => setMessage(null)} style={{ marginTop: 12, borderRadius: 12, backgroundColor: message.bad ? '#FEE2E2' : '#ECFCCB', padding: 10 }}>
          <Text testID="friends-message" style={{ fontSize: 13, color: message.bad ? '#B91C1C' : '#14361B' }}>
            {message.text}
          </Text>
        </Pressable>
      ) : null}

      {loading ? (
        <View testID="friends-loading" style={{ marginTop: 24, gap: 12 }}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ height: 80, borderRadius: 22, backgroundColor: '#F1F5F9' }} />
          ))}
        </View>
      ) : (
        <>
          {data && data.incoming.length > 0 ? (
            <>
              <SectionTitle>Friend requests</SectionTitle>
              <View style={{ gap: 10 }}>
                {data.incoming.map((request) => (
                  <Card key={request.id} testID={`friend-request-${request.id}`}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <Avatar person={request.person} />
                      <Text style={{ flex: 1, fontSize: 15, fontFamily: theme.font.semibold, color: INK }}>{request.person.name}</Text>
                      <Pill
                        testID={`friend-accept-${request.id}`}
                        label="Accept"
                        disabled={busy !== null}
                        onPress={() => void run(request.id, () => answerRequest(http, request.id, true), "Couldn't accept")}
                      />
                      <Pill
                        testID={`friend-decline-${request.id}`}
                        label="Decline"
                        tone="plain"
                        disabled={busy !== null}
                        onPress={() => void run(request.id, () => answerRequest(http, request.id, false), "Couldn't decline")}
                      />
                    </View>
                  </Card>
                ))}
              </View>
            </>
          ) : null}

          <SectionTitle>From your friends</SectionTitle>
          {food.length + things.length === 0 ? (
            <Card testID="friends-shares-empty">
              <Text style={{ fontSize: 13, color: MUTED }}>
                {data && data.friends.length > 0
                  ? 'Nothing shared right now. When a friend shares food about to expire, it shows here first.'
                  : 'Add friends below. What they share shows here, the food that expires soonest first.'}
              </Text>
            </Card>
          ) : (
            <View style={{ gap: 10 }}>
              {food.length > 0 ? <Text style={{ fontSize: 13, fontFamily: theme.font.semibold, color: INK }}>Expiring soon</Text> : null}
              {food.map((item) => (
                <FriendShareCard
                  key={item.id}
                  share={item}
                  busy={busy === item.id}
                  unread={unreadFor(item.id)}
                  onChat={() => openChat(item.id)}
                  onSave={() => void run(item.id, async () => {
                    await saveShare(http, item.id);
                    return 'Saved. Chat to arrange pick-up.';
                  }, "Couldn't save it")}
                />
              ))}
              {things.length > 0 ? (
                <Text style={{ marginTop: food.length > 0 ? 8 : 0, fontSize: 13, fontFamily: theme.font.semibold, color: INK }}>Other things</Text>
              ) : null}
              {things.map((item) => (
                <FriendShareCard
                  key={item.id}
                  share={item}
                  busy={busy === item.id}
                  unread={unreadFor(item.id)}
                  onChat={() => openChat(item.id)}
                  onSave={() => void run(item.id, async () => {
                    await saveShare(http, item.id);
                    return "It's yours. Chat to arrange pick-up.";
                  }, "Couldn't take it")}
                />
              ))}
            </View>
          )}

          <SectionTitle>{"You're sharing"}</SectionTitle>
          {(mine.data ?? []).length === 0 ? (
            <Card testID="friends-mine-empty">
              <Text style={{ fontSize: 13, color: MUTED }}>
                Tap a food in My Grocery, or use a SnapDivert item, and choose Share with friends.
              </Text>
              <View style={{ marginTop: 10, flexDirection: 'row', gap: 8 }}>
                <Pill testID="friends-open-grocery" label="My Grocery" tone="plain" onPress={() => navigation.navigate('/grocery/history')} />
                <Pill testID="friends-open-snapdivert" label="SnapDivert" tone="plain" onPress={() => navigation.navigate('/snapdivert/history')} />
              </View>
            </Card>
          ) : (
            <View style={{ gap: 10 }}>
              {(mine.data ?? []).map((item) => (
                <MyShareCard
                  key={item.id}
                  share={item}
                  busy={busy === item.id}
                  unread={unreadFor(item.id)}
                  onChat={() => openChat(item.id)}
                  onWithdraw={() => void run(item.id, () => withdrawShare(http, item.id), "Couldn't stop sharing")}
                />
              ))}
            </View>
          )}

          <SectionTitle>Add a friend</SectionTitle>
          <Card testID="friends-add">
            <Text style={{ fontSize: 13, color: MUTED }}>Your friend code</Text>
            <View style={{ marginTop: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <Text testID="friends-code" style={{ fontSize: 24, letterSpacing: 3, fontFamily: theme.font.bold, color: INK }}>
                {data?.code || '······'}
              </Text>
              <Pill
                testID="friends-invite"
                label="Invite"
                disabled={!data?.code}
                onPress={() => data?.code && void shareSheet.share(inviteMessage(data.code)).catch(() => undefined)}
              />
            </View>
            <View style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <TextInput
                testID="friends-entry"
                value={entry}
                onChangeText={setEntry}
                onSubmitEditing={add}
                placeholder="Their code or email"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="done"
                style={{
                  flex: 1,
                  height: 42,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: '#D1D5DB',
                  paddingHorizontal: 16,
                  fontSize: 14,
                  color: INK,
                }}
              />
              <Pill testID="friends-add-submit" label={busy === 'add' ? 'Adding…' : 'Add'} disabled={busy !== null || !entry.trim()} onPress={add} />
            </View>
          </Card>

          <SectionTitle>{`Your friends${data && data.friends.length ? ` · ${data.friends.length}` : ''}`}</SectionTitle>
          {data && data.friends.length + data.outgoing.length > 0 ? (
            <View style={{ gap: 10 }}>
              {data.friends.map((friend) => (
                <Card key={friend.id} testID={`friend-${friend.id}`}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Avatar person={friend} />
                    <Text style={{ flex: 1, fontSize: 15, fontFamily: theme.font.semibold, color: INK }}>{friend.name}</Text>
                    <Pill
                      testID={`friend-remove-${friend.id}`}
                      label="Remove"
                      tone="danger"
                      disabled={busy !== null}
                      onPress={() => void run(friend.id, () => removeFriend(http, friend.id), "Couldn't remove")}
                    />
                  </View>
                </Card>
              ))}
              {data.outgoing.map((request) => (
                <Card key={request.id} testID={`friend-outgoing-${request.id}`}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Avatar person={request.person} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15, fontFamily: theme.font.semibold, color: INK }}>{request.person.name}</Text>
                      <Text style={{ fontSize: 12, color: MUTED }}>Request sent</Text>
                    </View>
                    <Pill
                      testID={`friend-cancel-${request.id}`}
                      label="Cancel"
                      tone="plain"
                      disabled={busy !== null}
                      onPress={() => void run(request.id, () => removeFriend(http, request.person.id), "Couldn't cancel")}
                    />
                  </View>
                </Card>
              ))}
            </View>
          ) : (
            <Card>
              <Text style={{ fontSize: 13, color: MUTED }}>No friends yet. Send your code with Invite, or enter a friend&apos;s code above.</Text>
            </Card>
          )}
        </>
      )}
    </ChromeScreen>
  );
}
