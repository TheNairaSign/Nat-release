import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { GroceryHistoryScreen } from '@/features/grocery';
import { createMemoryStore } from '@/shared/adapters/key-value-store.memory';
import { resetDeveloperMode } from '@/shared/hooks/use-developer-mode';
import { renderWithProviders } from '@/test/render';

const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const http = {
  request: async ({ path }: { path: string }) => {
    if (path === '/grocery/scans') {
      return {
        status: 200,
        body: {
          data: [
            {
              cartId: 'c1',
              scannedAt: new Date().toISOString(),
              items: [
                { _id: 'i1', tag: 1, name: 'kiwi', expiresOn: day(2), status: 'active', packaging: null },
                { _id: 'i2', tag: 2, name: 'yogurt', expiresOn: day(-2), status: 'active', packaging: null },
              ],
            },
          ],
        },
      };
    }
    if (path.startsWith('/grocery/stats')) return { status: 200, body: { data: { used: 0, wasted: 0, savedShare: 0 } } };
    return { status: 200, body: {} };
  },
};

describe('GroceryHistoryScreen before anything is marked', () => {
  beforeEach(() => resetDeveloperMode());

  it('still shows the Last 30 days card, waiting for the first', async () => {
    await renderWithProviders(<GroceryHistoryScreen />, { ports: { http } });
    await waitFor(() => expect(screen.getByTestId('grocery-stats')).toBeTruthy());
    expect(screen.getByText('–')).toBeTruthy();
    expect(screen.getByText('Mark food Eaten or Thrown away to see your share')).toBeTruthy();
    expect(screen.getByTestId('grocery-make-recipe')).toBeTruthy();
  });

  it('offers Share with friends on food still good, not on expired food', async () => {
    await renderWithProviders(<GroceryHistoryScreen />, {
      ports: { http, kv: createMemoryStore(new Map([['developer-mode', 'true']])) },
    });
    await waitFor(() => expect(screen.getByText('kiwi')).toBeTruthy());
    await fireEvent.press(screen.getByLabelText('kiwi: more options'));
    expect(screen.getByText('Share with friends')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Close'));
    await fireEvent.press(screen.getByLabelText('yogurt: more options'));
    expect(screen.queryByText('Share with friends')).toBeNull();
  });
});
