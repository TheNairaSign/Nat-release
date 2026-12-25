import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { useSessionStore } from '@/features/auth';
import { DeleteAccountScreen } from '@/features/profile';
import { createMemorySecureStore } from '@/shared/adapters/secure-store.memory';
import {
  SAVED_LOGIN_KEY,
  SESSION_TOKEN_KEY,
  SESSION_USER_KEY,
} from '@/shared/config/constants';
import { renderWithProviders } from '@/test/render';

async function setup(request: jest.Mock) {
  const secureStore = createMemorySecureStore();
  await secureStore.set(SESSION_TOKEN_KEY, 'token');
  await secureStore.set(SESSION_USER_KEY, 'u1');
  await secureStore.set(SAVED_LOGIN_KEY, '{"email":"ada@example.com","password":"pw"}');
  const replace = jest.fn();
  const back = jest.fn();
  await renderWithProviders(<DeleteAccountScreen />, {
    ports: { http: { request }, secureStore, navigation: { navigate() {}, replace, back } },
  });
  useSessionStore.setState({ session: { token: 'token', userId: 'u1' }, hydrated: true });
  return { secureStore, replace, back };
}

describe('DeleteAccountScreen', () => {
  it('sends nothing until DELETE is typed', async () => {
    const request = jest.fn();
    await setup(request);
    await fireEvent.press(screen.getByTestId('delete-account-submit'));
    await fireEvent.changeText(screen.getByTestId('delete-account-word'), 'DELET');
    await fireEvent.press(screen.getByTestId('delete-account-submit'));
    expect(request).not.toHaveBeenCalled();
  });

  it('deletes the account, then clears the session and the remembered login', async () => {
    const request = jest.fn(async () => ({ status: 200, body: { data: { deleted: true } } }));
    const { secureStore, replace } = await setup(request);
    await fireEvent.changeText(screen.getByTestId('delete-account-word'), 'delete ');
    await fireEvent.press(screen.getByTestId('delete-account-submit'));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/sign-in'));
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith({
      path: '/profile',
      method: 'DELETE',
      body: { confirm: 'DELETE' },
    });
    expect(await secureStore.get(SESSION_TOKEN_KEY)).toBeNull();
    expect(await secureStore.get(SESSION_USER_KEY)).toBeNull();
    expect(await secureStore.get(SAVED_LOGIN_KEY)).toBeNull();
    expect(useSessionStore.getState().session).toBeNull();
  });

  it("stays signed in and shows the server's words when it refuses", async () => {
    const request = jest.fn(async () => ({
      status: 403,
      body: { message: 'An admin account is removed by another admin' },
    }));
    const { secureStore, replace } = await setup(request);
    await fireEvent.changeText(screen.getByTestId('delete-account-word'), 'DELETE');
    await fireEvent.press(screen.getByTestId('delete-account-submit'));
    expect(await screen.findByText('An admin account is removed by another admin')).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
    expect(await secureStore.get(SESSION_TOKEN_KEY)).toBe('token');
  });

  it('can be tried again after the connection drops', async () => {
    const request = jest
      .fn()
      .mockRejectedValueOnce(new Error('Network request failed'))
      .mockResolvedValueOnce({ status: 200, body: {} });
    const { replace } = await setup(request);
    await fireEvent.changeText(screen.getByTestId('delete-account-word'), 'DELETE');
    await fireEvent.press(screen.getByTestId('delete-account-submit'));
    expect(await screen.findByTestId('delete-account-error')).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('delete-account-submit'));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/sign-in'));
  });

  it('goes back when they keep the account', async () => {
    const request = jest.fn();
    const { back } = await setup(request);
    await fireEvent.press(screen.getByTestId('delete-account-cancel'));
    expect(back).toHaveBeenCalled();
    expect(request).not.toHaveBeenCalled();
  });
});
