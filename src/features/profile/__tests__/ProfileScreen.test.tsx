import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { ProfileScreen } from '@/features/profile';
import { createMemoryStore } from '@/shared/adapters/key-value-store.memory';
import { createFeatureFlags } from '@/shared/config/feature-flags';
import { DEVELOPER_MODE_KEY, resetDeveloperMode } from '@/shared/hooks/use-developer-mode';
import { renderWithProviders } from '@/test/render';

function httpForProfile() {
  return {
    request: async ({ path }: { path: string }) => {
      if (path === '/profile') {
        return {
          status: 200,
          body: {
            firstName: 'Ada',
            lastName: 'Lovelace',
            email: 'ada@example.com',
            pointsEarned: 40,
            carbonUnits: 12.5,
          },
        };
      }
      if (path === '/allowance/me') {
        return {
          status: 200,
          body: {
            data: {
              enabled: true,
              tier: 'free',
              tierName: 'Freemium',
              tokens: { used: 320, total: 1000, left: 680, extra: 0 },
              kinds: [],
            },
          },
        };
      }
      return { status: 200, body: {} };
    },
  };
}

describe('ProfileScreen', () => {
  it('shows activity rows and navigates', async () => {
    const navigate = jest.fn();
    await renderWithProviders(<ProfileScreen />, {
      ports: {
        http: httpForProfile(),
        navigation: { navigate, replace() {}, back() {} },
      },
    });
    await waitFor(() => {
      expect(screen.getByText('Ada Lovelace')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('profile-dropoffs'));
    expect(navigate).toHaveBeenCalledWith('/dropoff/all');
    await fireEvent.press(screen.getByTestId('profile-impact'));
    expect(navigate).toHaveBeenCalledWith('/impact');
    await fireEvent.press(screen.getByTestId('profile-delete-account'));
    expect(navigate).toHaveBeenCalledWith('/profile/delete-account');
  });

  it('shows tokens used on the CU card, and no NatPoints or Rewards', async () => {
    const navigate = jest.fn();
    await renderWithProviders(<ProfileScreen />, {
      ports: {
        http: httpForProfile(),
        navigation: { navigate, replace() {}, back() {} },
      },
    });
    await waitFor(() => {
      expect(screen.getByText('TK used')).toBeTruthy();
    });
    expect(screen.getByText('12.5 CU')).toBeTruthy();
    expect(screen.queryByText('NatPoints')).toBeNull();
    expect(screen.queryByText('Rewards')).toBeNull();
    await fireEvent.press(screen.getByTestId('profile-tokens'));
    expect(navigate).toHaveBeenCalledWith('/tokens');
  });

  it('turns developer mode on with seven taps on the version, showing Friends', async () => {
    resetDeveloperMode();
    const navigate = jest.fn();
    await renderWithProviders(<ProfileScreen />, {
      ports: {
        http: httpForProfile(),
        navigation: { navigate, replace() {}, back() {} },
      },
    });
    await waitFor(() => expect(screen.getByTestId('profile-version')).toBeTruthy());
    expect(screen.queryByTestId('profile-friends')).toBeNull();
    for (let i = 0; i < 7; i += 1) await fireEvent.press(screen.getByTestId('profile-version'));
    await waitFor(() => expect(screen.getByTestId('profile-friends')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('profile-friends'));
    expect(navigate).toHaveBeenCalledWith('/friends');
    resetDeveloperMode();
  });

  it('has no developer mode in a store build, even on a phone that had it on', async () => {
    resetDeveloperMode();
    const kv = createMemoryStore();
    await kv.set(DEVELOPER_MODE_KEY, true);
    await renderWithProviders(<ProfileScreen />, {
      ports: { http: httpForProfile(), kv, flags: createFeatureFlags({ developerMode: false }) },
    });
    await waitFor(() => expect(screen.getByTestId('profile-version')).toBeTruthy());
    for (let i = 0; i < 7; i += 1) await fireEvent.press(screen.getByTestId('profile-version'));
    expect(screen.queryByTestId('profile-friends')).toBeNull();
    expect(screen.queryByTestId('profile-developer-note')).toBeNull();
    resetDeveloperMode();
  });
});
