import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { HomeScreen } from '@/features/home';
import { createMemoryStore } from '@/shared/adapters/key-value-store.memory';
import { resetDeveloperMode } from '@/shared/hooks/use-developer-mode';
import { renderWithProviders } from '@/test/render';

const soon = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);

function server() {
  return jest.fn(async ({ path, method }: { path: string; method?: string }) => {
    if (path === '/profile') {
      return { status: 200, body: { firstName: 'Ada', carbonUnits: 1, isEmailVerified: true, phoneNumber: '1' } };
    }
    if (path.startsWith('/grocery/items')) {
      return { status: 200, body: { data: [{ _id: 'g1', name: 'kiwi', expiresOn: soon, status: 'active' }] } };
    }
    if (path === '/friends/shares' && method === 'POST') {
      return { status: 201, body: { data: { _id: 's1', kind: 'food', name: 'kiwi', status: 'open' } } };
    }
    return { status: 200, body: [] };
  });
}

describe('Home grocery card Share', () => {
  beforeEach(() => resetDeveloperMode());

  it('shares the picked food with friends in developer mode', async () => {
    const request = server();
    await renderWithProviders(<HomeScreen />, {
      ports: { http: { request }, kv: createMemoryStore(new Map([['developer-mode', 'true']])) },
    });
    await waitFor(() => expect(screen.getByTestId('home-grocery-g1')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('home-grocery-g1'));
    await waitFor(() => expect(screen.getByTestId('home-card-share')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('home-card-share'));
    await waitFor(() => expect(screen.getByText('kiwi shared with your friends')).toBeTruthy());
    const post = request.mock.calls.find(([c]) => c.path === '/friends/shares' && c.method === 'POST');
    expect(post?.[0]).toMatchObject({ body: { groceryItemId: 'g1' } });
  });

  it('has no Share without developer mode', async () => {
    await renderWithProviders(<HomeScreen />, { ports: { http: { request: server() } } });
    await waitFor(() => expect(screen.getByTestId('home-grocery-g1')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('home-grocery-g1'));
    expect(screen.getByText('Find where')).toBeTruthy();
    expect(screen.queryByTestId('home-card-share')).toBeNull();
  });
});
