import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { ProfileScreen } from '@/features/profile';
import { createMemorySecureStore } from '@/shared/adapters/secure-store.memory';
import { SAVED_LOGIN_KEY } from '@/shared/config/constants';
import type { AppPorts } from '@/shared/hooks/use-ports';
import { renderWithProviders } from '@/test/render';

type Call = { path: string; method?: string; body?: unknown };

function httpWith(deleteReply: { status: number; body: unknown }, user: Record<string, unknown> = {}) {
  const calls: Call[] = [];
  return {
    calls,
    http: {
      request: async (input: Call) => {
        calls.push(input);
        if (input.path === '/profile' && input.method === 'DELETE') return deleteReply;
        if (input.path === '/profile') {
          return {
            status: 200,
            body: { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', ...user },
          };
        }
        return { status: 200, body: {} };
      },
    },
  };
}

async function openSheet(
  http: ReturnType<typeof httpWith>['http'],
  replace = jest.fn(),
  ports: Partial<AppPorts> = {},
) {
  await renderWithProviders(<ProfileScreen />, {
    ports: { ...ports, http, navigation: { navigate() {}, replace, back() {} } },
  });
  await waitFor(() => expect(screen.getByTestId('profile-delete-account')).toBeTruthy());
  await fireEvent.press(screen.getByTestId('profile-delete-account'));
  return replace;
}

describe('Delete account', () => {
  it('only deletes once DELETE is typed, then signs out', async () => {
    const { http, calls } = httpWith({ status: 200, body: { data: { deleted: true } } });
    const replace = await openSheet(http);
    await fireEvent.press(screen.getByTestId('delete-account-submit'));
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
    await fireEvent.changeText(screen.getByTestId('delete-account-confirm'), 'delete');
    await fireEvent.press(screen.getByTestId('delete-account-submit'));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/sign-in'));
    expect(calls.find((c) => c.method === 'DELETE')).toEqual(
      expect.objectContaining({ path: '/profile', body: { confirm: 'delete' } }),
    );
  });

  it('drops the remembered login from the phone too', async () => {
    const secureStore = createMemorySecureStore();
    await secureStore.set(SAVED_LOGIN_KEY, 'remembered');
    const { http } = httpWith({ status: 200, body: { data: { deleted: true } } });
    const replace = await openSheet(http, jest.fn(), { secureStore });
    await fireEvent.changeText(screen.getByTestId('delete-account-confirm'), 'DELETE');
    await fireEvent.press(screen.getByTestId('delete-account-submit'));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/sign-in'));
    expect(await secureStore.get(SAVED_LOGIN_KEY)).toBeNull();
  });

  it("shows the server's reason and stays signed in when it fails", async () => {
    const { http } = httpWith({ status: 500, body: { message: 'Stripe is down' } });
    const replace = await openSheet(http);
    await fireEvent.changeText(screen.getByTestId('delete-account-confirm'), 'DELETE');
    await fireEvent.press(screen.getByTestId('delete-account-submit'));
    await waitFor(() => expect(screen.getByTestId('delete-account-problem')).toBeTruthy());
    expect(screen.getByText('Stripe is down')).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });

  it('admins have no delete row', async () => {
    const { http } = httpWith({ status: 200, body: {} }, { isAdmin: true });
    await renderWithProviders(<ProfileScreen />, {
      ports: { http, navigation: { navigate() {}, replace() {}, back() {} } },
    });
    await waitFor(() => expect(screen.getByText('Ada Lovelace')).toBeTruthy());
    expect(screen.queryByTestId('profile-delete-account')).toBeNull();
  });
});
