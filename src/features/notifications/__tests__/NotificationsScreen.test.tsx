import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { NotificationsScreen } from '@/features/notifications';
import { renderWithProviders } from '@/test/render';

type Call = { path: string; method?: string };

const now = new Date().toISOString();
const DOCS = [
  { _id: 'n1', title: 'Milk expires tomorrow', message: 'Use it today', read: false, category: 'groceries', link: '/grocery/history', createdAt: now },
  { _id: 'n2', title: 'You earned points', message: '20 Carbon Units', read: false, createdAt: now },
  { _id: 'n3', title: 'Welcome', message: 'Glad you are here', read: true, createdAt: now },
];

function http() {
  const calls: Call[] = [];
  return {
    calls,
    port: {
      request: async (call: Call) => {
        calls.push(call);
        if (call.path.startsWith('/notifications?')) {
          return { status: 200, body: { data: { docs: DOCS, hasNextPage: false, nextPage: null, totalDocs: 3 } } };
        }
        return { status: 200, body: { data: {} } };
      },
    },
  };
}

describe('NotificationsScreen', () => {
  it('groups them, filters by category, and opens the right screen', async () => {
    const { port, calls } = http();
    const navigate = jest.fn();
    await renderWithProviders(<NotificationsScreen />, {
      ports: { http: port, navigation: { navigate, replace() {}, back() {} } },
    });
    await waitFor(() => expect(screen.getByText('2 unread')).toBeTruthy());
    expect(screen.getByText('Today')).toBeTruthy();
    expect(screen.getByText('Groceries · now')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('notifications-filter-rewards'));
    expect(screen.queryByText('Milk expires tomorrow')).toBeNull();
    expect(screen.getByText('You earned points')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('notifications-filter-all'));
    await fireEvent.press(screen.getByTestId('notification-n1'));
    expect(navigate).toHaveBeenCalledWith('/grocery/history');
    expect(calls.some((c) => c.path === '/notifications/n1' && c.method === 'PUT')).toBe(true);
    await waitFor(() => expect(screen.queryByTestId('notification-unread-n1')).toBeNull());
  });

  it('marks all read and deletes one', async () => {
    const { port, calls } = http();
    await renderWithProviders(<NotificationsScreen />, { ports: { http: port } });
    await waitFor(() => expect(screen.getByTestId('notifications-mark-all')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('notifications-mark-all'));
    await waitFor(() => expect(screen.getByText("You're all caught up")).toBeTruthy());
    expect(calls.some((c) => c.path === '/notifications' && c.method === 'PUT')).toBe(true);
    await fireEvent.press(screen.getByTestId('notification-delete-n3'));
    await waitFor(() => expect(screen.queryByText('Welcome')).toBeNull());
    expect(calls.some((c) => c.path === '/notifications/n3' && c.method === 'DELETE')).toBe(true);
  });
});
