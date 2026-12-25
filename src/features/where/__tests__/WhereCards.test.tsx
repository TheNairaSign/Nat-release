import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { WhereScreen } from '@/features/where';
import { createMemoryStore } from '@/shared/adapters/key-value-store.memory';
import { createFeatureFlags } from '@/shared/config/feature-flags';
import { resetDeveloperMode } from '@/shared/hooks/use-developer-mode';
import { renderWithProviders } from '@/test/render';

const origin = { latitude: 41.3959, longitude: -72.8968 };
const locationPort = {
  requestPermission: async () => true,
  getPermissionStatus: async () => 'granted' as const,
  getCurrentPosition: async () => origin,
};

const post = {
  id: 'p1',
  title: 'Wooden chair',
  description: 'Free on the curb.',
  photos: ['https://x/1.jpg'],
  latitude: 41.396,
  longitude: -72.897,
  postedAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
  lastSeenAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
  faded: false,
  postedBy: 'Ada',
  mine: false,
};

function http(calls: { path: string; method?: string; body?: unknown }[]) {
  return {
    request: async (req: { path: string; method?: string; body?: unknown }) => {
      calls.push(req);
      const { path, method } = req;
      if (path === '/profile') {
        return { status: 200, body: { data: { municipalTownId: 't1', whereCardOrder: ['municipal'] } } };
      }
      if (path.startsWith('/municipal/public/towns')) {
        return { status: 200, body: { data: { towns: [{ id: 't1', name: 'Hamden', hasBins: true }] } } };
      }
      if (path === '/municipal/public/t1/bins') {
        return {
          status: 200,
          body: { data: { bins: [{ _id: 'b1', name: 'Blue bin', color: '#2563EB', materials: [{ material: 'plastic' }] }] } },
        };
      }
      if (path === '/materials/primary-types') {
        return { status: 200, body: { data: { primaryTypes: ['plastic', 'glass'] } } };
      }
      if (path.startsWith('/curbside?')) return { status: 200, body: { status: 'success', data: [post] } };
      if (path === '/curbside/p1/still-there') {
        return { status: 200, body: { data: { ...post, lastSeenAt: new Date().toISOString() } } };
      }
      if (path === '/profile/where-cards' && method === 'PUT') return { status: 200, body: { data: {} } };
      return { status: 200, body: [] };
    },
  };
}

describe('Where cards in developer mode', () => {
  beforeEach(() => resetDeveloperMode());

  it('opens on the saved first card: the subscribed town, with its bins', async () => {
    const calls: { path: string; method?: string; body?: unknown }[] = [];
    await renderWithProviders(<WhereScreen />, {
      ports: {
        http: http(calls),
        location: locationPort,
        kv: createMemoryStore(new Map([['developer-mode', 'true']])),
      },
    });
    await waitFor(() => expect(screen.getByTestId('where-town-card')).toBeTruthy());
    expect(screen.getByText('Hamden')).toBeTruthy();
    expect(screen.getByText('Pick a material to see which bin it goes in.')).toBeTruthy();
    await fireEvent.press(await screen.findByTestId('where-town-chip-Plastic'));
    expect(screen.getByText('Plastic goes in Blue bin.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('where-town-chip-Glass'));
    expect(screen.getByText("Not in Hamden's bins.")).toBeTruthy();
  });

  it('shows Curbside posts as pins and says still there', async () => {
    const calls: { path: string; method?: string; body?: unknown }[] = [];
    await renderWithProviders(<WhereScreen />, {
      ports: {
        http: http(calls),
        location: locationPort,
        kv: createMemoryStore(new Map([['developer-mode', 'true']])),
      },
    });
    await fireEvent.press(await screen.findByTestId('where-curbside-card'));
    await waitFor(() => expect(screen.getByText('1 near you')).toBeTruthy());
    await fireEvent.press(await screen.findByTestId('where-place-curbside:p1'));
    expect(screen.getByTestId('curbside-meta').props.children).toBe('Ada posted 2 h ago');
    await fireEvent.press(screen.getByTestId('curbside-still-there'));
    await waitFor(() => expect(screen.getByText('Thanks, it stays on the map another 7 days.')).toBeTruthy());
    expect(calls.some((c) => c.path === '/curbside/p1/still-there' && c.method === 'POST')).toBe(true);
  });

  it('saves the card order on the account', async () => {
    const calls: { path: string; method?: string; body?: unknown }[] = [];
    await renderWithProviders(<WhereScreen />, {
      ports: {
        http: http(calls),
        location: locationPort,
        kv: createMemoryStore(new Map([['developer-mode', 'true']])),
      },
    });
    await waitFor(() => expect(screen.getByTestId('where-town-card')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('where-card-order'));
    await fireEvent.press(screen.getByTestId('card-order-reset'));
    await fireEvent.press(screen.getByTestId('card-order-done'));
    await waitFor(() =>
      expect(calls.find((c) => c.path === '/profile/where-cards')?.body).toEqual({ order: [] }),
    );
  });

  it('has no Curbside in a store build, even on a phone that had developer mode on', async () => {
    const calls: { path: string; method?: string; body?: unknown }[] = [];
    await renderWithProviders(<WhereScreen />, {
      ports: {
        http: http(calls),
        location: locationPort,
        kv: createMemoryStore(new Map([['developer-mode', 'true']])),
        flags: createFeatureFlags({ developerMode: false }),
      },
    });
    await waitFor(() => expect(screen.getByTestId('where-card-order')).toBeTruthy());
    await waitFor(() => expect(calls.some((c) => c.path === '/profile')).toBe(true));
    expect(screen.queryByTestId('where-curbside-card')).toBeNull();
    expect(screen.queryByTestId('where-town-card')).toBeNull();
    expect(calls.some((c) => c.path.startsWith('/curbside'))).toBe(false);
  });
});
