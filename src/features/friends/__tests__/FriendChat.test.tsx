import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { chatSuggestions, parseShare } from '@/core/friends';
import { pushRoute } from '@/core/notifications';
import { FriendChatScreen, FriendsScreen } from '@/features/friends';
import { renderWithProviders } from '@/test/render';

type Call = { path: string; method?: string; body?: unknown };

const ADA = { id: 'ada', name: 'Ada Obi', photo: null };
const ME = { id: 'me', name: 'Me', photo: null };
const SAVED = { id: 's1', kind: 'food', name: 'yoghurt', status: 'saved', owner: ADA, savedBy: ME, savedByMe: true };
const MINE = { id: 'm1', kind: 'thing', name: 'lamp', status: 'saved', owner: ME, mine: true, savedBy: ADA, imageUrl: 'https://x/lamp.jpg', box: { xMin: 0.2, yMin: 0.1, xMax: 0.6, yMax: 0.5 } };

function http(messages: unknown[] = []) {
  const calls: Call[] = [];
  return {
    calls,
    port: {
      request: async (call: Call) => {
        calls.push(call);
        if (call.path === '/friends') return { status: 200, body: { data: { code: 'K7P2QX', friends: [ADA], incoming: [], outgoing: [] } } };
        if (call.path === '/friends/shares') return { status: 200, body: { data: [SAVED] } };
        if (call.path === '/friends/shares/mine') return { status: 200, body: { data: [MINE] } };
        if (call.path === '/friends/unread') return { status: 200, body: { data: { total: 2, byShare: { s1: 2 } } } };
        if (call.path === '/friends/shares/s1/messages' && call.method === 'POST') {
          return { status: 201, body: { data: { id: 'n1', text: (call.body as { text: string }).text, mine: true, createdAt: '' } } };
        }
        if (call.path === '/friends/shares/s1/messages') {
          return { status: 200, body: { data: { share: SAVED, with: ADA, messages } } };
        }
        return { status: 200, body: { data: {} } };
      },
    },
  };
}

describe('Friends chat', () => {
  it('opens a chat from a saved share, with its unread count, and a bag or a photo for each', async () => {
    const { port } = http();
    const navigate = jest.fn();
    await renderWithProviders(<FriendsScreen />, {
      ports: { http: port, navigation: { navigate, replace() {}, back() {} } },
    });
    await waitFor(() => expect(screen.getByTestId('friend-chat-open-s1')).toBeTruthy());
    expect(screen.getAllByText('Chat with Ada Obi')).toHaveLength(2);
    expect(screen.getByTestId('friend-chat-unread-s1')).toBeTruthy();
    expect(screen.getByTestId('share-thumb-bag')).toBeTruthy();
    expect(screen.getByTestId('share-thumb-photo')).toBeTruthy();
    expect(screen.queryByTestId('my-share-withdraw-m1')).toBeNull();
    await fireEvent.press(screen.getByTestId('friend-chat-open-s1'));
    expect(navigate).toHaveBeenCalledWith('/friends/chat/s1');
  });

  it('offers quick replies in an empty chat and sends one', async () => {
    const { port, calls } = http();
    await renderWithProviders(<FriendChatScreen shareId="s1" />, { ports: { http: port } });
    await waitFor(() => expect(screen.getByText('Say hello and agree when and where to pass it on.')).toBeTruthy());
    expect(screen.getByText('Ada Obi')).toBeTruthy();
    expect(screen.getByText('about yoghurt')).toBeTruthy();
    await fireEvent.press(screen.getByText('Thanks! When can I pick it up?'));
    await fireEvent.press(screen.getByTestId('friend-chat-send'));
    await waitFor(() =>
      expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ text: 'Thanks! When can I pick it up?' }),
    );
    await waitFor(() => expect(screen.getByTestId('friend-chat-message-n1')).toBeTruthy());
  });

  it('shows the messages, theirs and mine', async () => {
    const { port } = http([
      { id: 'a', text: 'On my porch', mine: false, createdAt: '' },
      { id: 'b', text: 'Coming at 6', mine: true, createdAt: '' },
    ]);
    await renderWithProviders(<FriendChatScreen shareId="s1" />, { ports: { http: port } });
    await waitFor(() => expect(screen.getByText('Coming at 6')).toBeTruthy());
    expect(screen.getByText('On my porch')).toBeTruthy();
    expect(screen.queryByTestId('friend-chat-suggestion')).toBeNull();
  });

  it('picks replies for the owner and the friend, and routes a chat push', () => {
    const mine = parseShare(MINE);
    expect(chatSuggestions(mine)[0]).toBe("It's on my porch, come by any time today.");
    expect(mine?.box).toEqual({ xMin: 0.2, yMin: 0.1, xMax: 0.6, yMax: 0.5 });
    expect(pushRoute({ type: 'friends', screen: 'friends-chat', shareId: 's1' })).toBe('/friends/chat/s1');
    expect(pushRoute({ type: 'friends', screen: 'friends', shareId: 's1' })).toBe('/friends');
    expect(pushRoute({ type: 'other' })).toBeNull();
  });
});
