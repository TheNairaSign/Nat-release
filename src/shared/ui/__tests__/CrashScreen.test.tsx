import { fireEvent, render, screen } from '@testing-library/react-native';

import { CrashScreen } from '../CrashScreen';

describe('CrashScreen', () => {
  it('names the error and tries again', async () => {
    const retry = jest.fn(async () => {});
    await render(<CrashScreen error={new Error('undefined is not a function')} retry={retry} />);
    expect(screen.getByText('Something went wrong')).toBeTruthy();
    expect(screen.getByText('undefined is not a function')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('crash-retry'));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
