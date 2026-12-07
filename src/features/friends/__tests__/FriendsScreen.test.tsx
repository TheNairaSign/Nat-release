import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { FriendsScreen } from '@/features/friends';
import { renderWithProviders } from '@/test/render';

type Call = { path: string; method?: string; body?: unknown };

const ADA = { id: 'ada', name: 'Ada Obi', photo: null };

function http() {
  const calls: Call[] = [];
  return {
    calls,
    port: {
      request: async (call: Call) => {
        calls.push(call);
        if (call.path === '/friends') {
          return {
            status: 200,
            body: { data: { code: 'K7P2QX', friends: [ADA], incoming: [{ id: 'r1', person: { id: 'cal', name: 'Cal', photo: null } }], outgoing: [] } },
          };
        }
        if (call.path === '/friends/shares') {
          return {
            status: 200,
            body: {
              data: [
                { id: 's1', kind: 'food', name: 'yoghurt', expiresOn: new Date().toISOString(), status: 'open', owner: ADA },
                { id: 's2', kind: 'thing', name: 'lamp', condition: 'good', status: 'open', owner: ADA },
              ],
            },
          };
        }
        if (call.path === '/friends/shares/mine') return { status: 200, body: { data: [] } };
        if (call.path === '/friends/join') return { status: 200, body: { data: { status: 'friends' } } };
        return { status: 200, body: { data: { status: 'saved' } } };
      },
    },
  };
}

describe('FriendsScreen', () => {
  it("shows friends' food first, then things, and saves one", async () => {
    const { port, calls } = http();
    await renderWithProviders(<FriendsScreen />, { ports: { http: port } });
    await waitFor(() => expect(screen.getByTestId('friend-share-s1')).toBeTruthy());
    expect(screen.getByText('Expiring soon')).toBeTruthy();
    expect(screen.getByText('Other things')).toBeTruthy();
    expect(screen.getByText('Save this food')).toBeTruthy();
    expect(screen.getByText("I'll take it")).toBeTruthy();
    await fireEvent.press(screen.getByTestId('friend-share-save-s1'));
    await waitFor(() => expect(calls.some((c) => c.path === '/friends/shares/s1/save' && c.method === 'POST')).toBe(true));
    await waitFor(() => expect(screen.getByTestId('friends-message')).toBeTruthy());
  });

  it('shows the code, accepts a request, and adds a friend by code', async () => {
    const { port, calls } = http();
    const share = { share: jest.fn(async () => undefined) };
    await renderWithProviders(<FriendsScreen />, { ports: { http: port, share } });
    await waitFor(() => expect(screen.getByTestId('friends-code')).toBeTruthy());
    expect(screen.getByText('K7P2QX')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('friends-invite'));
    expect(share.share).toHaveBeenCalledWith(expect.stringContaining('K7P2QX'));

    await fireEvent.press(screen.getByTestId('friend-accept-r1'));
    await waitFor(() => expect(calls.some((c) => c.path === '/friends/requests/r1/accept')).toBe(true));

    await fireEvent.changeText(screen.getByTestId('friends-entry'), 'ab3-k9z');
    await fireEvent.press(screen.getByTestId('friends-add-submit'));
    await waitFor(() => expect(calls.find((c) => c.path === '/friends/join')?.body).toEqual({ code: 'AB3K9Z' }));
  });
});
