import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { SignInScreen, useSessionStore } from '@/features/auth';
import { renderWithProviders } from '@/test/render';

describe('SignInScreen', () => {
  it('signs in against the API and replaces to home', async () => {
    const replace = jest.fn();
    const request = jest.fn(async () => ({
      status: 200,
      body: { token: 'jwt-1', user: { _id: 'user-1' } },
    }));

    await renderWithProviders(<SignInScreen />, {
      ports: {
        http: { request },
        navigation: { navigate() {}, replace, back() {} },
      },
    });

    await fireEvent.changeText(
      screen.getByTestId('sign-in-email'),
      'ada@natcycle.app',
    );
    await fireEvent.changeText(
      screen.getByTestId('sign-in-password'),
      'secret',
    );
    await fireEvent.press(screen.getByTestId('sign-in-submit'));

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('/home');
    });
    expect(request).toHaveBeenCalledWith({
      path: '/auth/signin',
      method: 'POST',
      body: { email: 'ada@natcycle.app', password: 'secret' },
    });
  });

  it('continues with Google: sends the ID token to the server and goes home', async () => {
    const replace = jest.fn();
    const request = jest.fn(async () => ({
      status: 200,
      body: { token: 'jwt-g', user: { _id: 'user-g' } },
    }));
    await renderWithProviders(<SignInScreen />, {
      ports: {
        http: { request },
        navigation: { navigate() {}, replace, back() {} },
        googleSignIn: {
          available: true,
          signIn: async () => ({
            type: 'success' as const,
            idToken: 'google-id-token',
            firstName: 'Ada',
            lastName: 'Lovelace',
          }),
        },
      },
    });

    await fireEvent.press(screen.getByTestId('auth-google'));

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/home'));
    expect(request).toHaveBeenCalledWith({
      path: '/auth/social',
      method: 'POST',
      body: {
        provider: 'google',
        idToken: 'google-id-token',
        firstName: 'Ada',
        lastName: 'Lovelace',
      },
    });
  });

  it('says when Google sign-in is not set up for this build', async () => {
    await renderWithProviders(<SignInScreen />, {
      ports: {
        googleSignIn: {
          available: true,
          signIn: async () => ({ type: 'error' as const, reason: 'setup' as const }),
        },
      },
    });
    await fireEvent.press(screen.getByTestId('auth-google'));
    expect(await screen.findByText(/isn't set up for this app yet/)).toBeTruthy();
  });

  it('shows no Google button when the build has no Google client id', async () => {
    await renderWithProviders(<SignInScreen />);
    expect(screen.queryByTestId('auth-google')).toBeNull();
  });

  it('honors a post-login redirect', async () => {
    const replace = jest.fn();
    await renderWithProviders(<SignInScreen redirectTo="/where" />, {
      ports: {
        http: {
          request: async () => ({
            status: 200,
            body: { token: 'jwt-1', user: { _id: 'user-1' } },
          }),
        },
        navigation: { navigate() {}, replace, back() {} },
      },
    });
    await fireEvent.changeText(
      screen.getByTestId('sign-in-email'),
      'ada@natcycle.app',
    );
    await fireEvent.changeText(
      screen.getByTestId('sign-in-password'),
      'secret',
    );
    await fireEvent.press(screen.getByTestId('sign-in-submit'));
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('/where');
    });
  });

  it('shows the API error string on a failed sign-in', async () => {
    await renderWithProviders(<SignInScreen />, {
      ports: {
        http: {
          request: async () => ({ status: 400, body: 'Email does not exist' }),
        },
      },
    });

    await fireEvent.changeText(
      screen.getByTestId('sign-in-email'),
      'missing@x.com',
    );
    await fireEvent.changeText(
      screen.getByTestId('sign-in-password'),
      'secret',
    );
    await fireEvent.press(screen.getByTestId('sign-in-submit'));

    await waitFor(() => {
      expect(screen.getByText('Email does not exist')).toBeTruthy();
    });
  });

  it('lets a guest browse without a session or sign-in request', async () => {
    const replace = jest.fn();
    const request = jest.fn();

    await renderWithProviders(<SignInScreen />, {
      ports: {
        http: { request },
        navigation: { navigate() {}, replace, back() {} },
      },
    });

    await fireEvent.press(screen.getByTestId('sign-in-guest'));

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('/guest/dashboard');
    });
    expect(request).not.toHaveBeenCalled();
    expect(useSessionStore.getState().session).toBeNull();
  });
});
