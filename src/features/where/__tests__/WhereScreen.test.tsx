import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { WhereScreen } from '@/features/where';
import { renderWithProviders } from '@/test/render';

const origin = { latitude: 6.5244, longitude: 3.3792 };

function httpForWhere(onReminder?: jest.Mock, onCall?: jest.Mock) {
  return {
    request: async ({ path, method, body }: { path: string; method?: string; body?: unknown }) => {
      onCall?.({ path, method, body });
      if (path === '/saved-places' && method !== 'POST') {
        return { status: 200, body: { data: [{ _id: 's1', targetType: 'location', targetId: 'center-1', targetName: 'Recycling center' }] } };
      }
      if (path === '/saved-places' || path === '/suggested-edits') {
        return { status: 201, body: { data: {} } };
      }
      if (path === '/materials/primary-types') {
        return {
          status: 200,
          body: { data: { primaryTypes: ['Food', 'plastic'] } },
        };
      }
      if (path.includes('/reminder')) {
        onReminder?.();
        return { status: 200, body: { ok: true } };
      }
      if (path.includes('simple-dropoff-locations/nearby')) {
        return {
          status: 200,
          body: {
            data: [
              {
                id: 'simple-1',
                name: 'Market bin',
                address: 'Lagos',
                record: true,
                bulkMaterialTypes: ['Food'],
                location: { coordinates: [3.38, 6.53] },
              },
            ],
          },
        };
      }
      if (path.includes('dropOff-location/nearest')) {
        return {
          status: 200,
          body: {
            data: [
              {
                _id: 'center-1',
                name: 'Recycling center',
                itemType: 'plastic',
                location: { coordinates: [3.37, 6.52] },
              },
            ],
          },
        };
      }
      if (path.includes('campaigns/map') || path.includes('campaigns/nearby')) {
        return {
          status: 200,
          body: {
            data: [
              {
                _id: 'c1',
                name: 'Community drive',
                status: 'active',
                // Campaigns are filtered by the selected material (web's
                // locationAcceptsCanonical), so these must accept Food to
                // appear when the screen opens with type="Food".
                materialTypes: ['Food'],
                location: { coordinates: [3.381, 6.531] },
                contactPhone: '+1 203 555 0100',
                paymentNote: 'Free to drop off',
              },
              {
                _id: 'c2',
                name: 'School fair',
                status: 'active',
                // Campaigns are filtered by the selected material (web's
                // locationAcceptsCanonical), so these must accept Food to
                // appear when the screen opens with type="Food".
                materialTypes: ['Food'],
                location: { coordinates: [3.382, 6.532] },
              },
              {
                // Built from linked drop-offs: no top-level location at all. Far away,
                // so it doesn't change the "near you" count.
                _id: 'c3',
                name: 'Two-site swap',
                status: 'active',
                materialTypes: ['Food'],
                locations: [
                  { simpleDropoffLocationId: { name: 'North hall', location: { coordinates: [-73.9, 40.7] } } },
                  { customLocation: { name: 'South yard', coordinates: [-73.95, 40.65] } },
                ],
              },
              {
                _id: 'c-hidden',
                name: 'Hidden one',
                status: 'active',
                isHidden: true,
                materialTypes: ['Food'],
                location: { coordinates: [3.383, 6.533] },
              },
            ],
          },
        };
      }
      if (path.includes('/attendance')) {
        return { status: 200, body: { data: { count: 3, attending: false } } };
      }
      return { status: 200, body: [] };
    },
  };
}

const locationPort = {
  requestPermission: async () => true,
  getPermissionStatus: async () => 'granted' as const,
  getCurrentPosition: async () => origin,
};

describe('WhereScreen', () => {
  it('pins an event at each of its linked locations, and skips hidden ones', async () => {
    await renderWithProviders(<WhereScreen initialFocus="events" />, {
      ports: { http: httpForWhere(), location: locationPort },
    });
    // c3 is far from the events in view, so the map draws it as a dot, not a full pin.
    await waitFor(() => expect(screen.getByTestId('where-map-dot-c3')).toBeTruthy());
    expect(screen.getByTestId('where-map-dot-c3::0')).toBeTruthy();
    expect(screen.queryByTestId('where-map-dot-c-hidden')).toBeNull();
    expect(screen.queryByTestId('where-place-c-hidden')).toBeNull();
  });

  it('hearts a place and starts filled when it is already saved', async () => {
    const onCall = jest.fn();
    await renderWithProviders(<WhereScreen />, {
      ports: { http: httpForWhere(undefined, onCall), location: locationPort },
    });
    await waitFor(() => expect(screen.getByTestId('where-place-simple-1')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('where-place-simple-1'));
    const heart = screen.getByTestId('where-save');
    expect(heart.props.accessibilityState.selected).toBe(false);
    await fireEvent.press(heart);
    await waitFor(() =>
      expect(onCall).toHaveBeenCalledWith(
        expect.objectContaining({
          path: '/saved-places',
          method: 'POST',
          body: expect.objectContaining({ targetType: 'location', targetId: 'simple-1' }),
        }),
      ),
    );
  });

  it('sends a suggested edit for the open place', async () => {
    const onCall = jest.fn();
    await renderWithProviders(<WhereScreen />, {
      ports: { http: httpForWhere(undefined, onCall), location: locationPort },
    });
    await waitFor(() => expect(screen.getByTestId('where-place-center-1')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('where-place-center-1'));
    expect(screen.getByTestId('where-save').props.accessibilityState.selected).toBe(true);
    await fireEvent.press(screen.getByTestId('where-suggest-edit'));
    await fireEvent.changeText(screen.getByTestId('where-suggest-edit-input'), 'Closed on Sundays now');
    await fireEvent.press(screen.getByTestId('where-suggest-edit-send'));
    await waitFor(() => expect(screen.getByText('Thanks for the heads up')).toBeTruthy());
    expect(onCall).toHaveBeenCalledWith(
      expect.objectContaining({
        path: '/suggested-edits',
        body: expect.objectContaining({ targetId: 'center-1', message: 'Closed on Sundays now' }),
      }),
    );
  });

  it('confirms the open place is real', async () => {
    const onCall = jest.fn();
    await renderWithProviders(<WhereScreen />, {
      ports: { http: httpForWhere(undefined, onCall), location: locationPort },
    });
    await waitFor(() => expect(screen.getByTestId('where-place-center-1')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('where-place-center-1'));
    expect(screen.getByText('Validate or Suggest an edit')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('where-suggest-edit'));
    await fireEvent.press(screen.getByTestId('where-validate-location'));
    await waitFor(() => expect(screen.getByText('Thanks for checking')).toBeTruthy());
    expect(onCall).toHaveBeenCalledWith(
      expect.objectContaining({
        path: '/suggested-edits/validate',
        method: 'POST',
        body: expect.objectContaining({ targetType: 'location', targetId: 'center-1' }),
      }),
    );
  });

  it('has a locate button that finds the person again', async () => {
    const getCurrentPosition = jest.fn(async () => origin);
    await renderWithProviders(<WhereScreen />, {
      ports: { http: httpForWhere(), location: { ...locationPort, getCurrentPosition } },
    });
    await waitFor(() => expect(screen.getByTestId('where-locate')).toBeTruthy());
    const before = getCurrentPosition.mock.calls.length;
    await fireEvent.press(screen.getByTestId('where-locate'));
    await waitFor(() => expect(getCurrentPosition.mock.calls.length).toBe(before + 1));
  });

  it('shows diversion chrome and applies a type query to chips', async () => {
    await renderWithProviders(<WhereScreen type="Food" />, {
      ports: { http: httpForWhere(), location: locationPort },
    });
    await waitFor(() => {
      expect(screen.getByText('Diversion Points')).toBeTruthy();
      expect(screen.getByText('Diversion Events')).toBeTruthy();
    });
    await waitFor(() => {
      expect(screen.getByTestId('where-chip-Food')).toBeTruthy();
    });
    // A material is picked, so the Events card names it, and Points offers the events.
    await waitFor(() => {
      expect(screen.getByText('2 nearby take food')).toBeTruthy();
    });
    expect(screen.getByText('2 events nearby take food →')).toBeTruthy();
  });

  it('opens Events from the "events nearby take" pill, and clears the material', async () => {
    await renderWithProviders(<WhereScreen type="Food" />, {
      ports: { http: httpForWhere(), location: locationPort },
    });
    await waitFor(() => {
      expect(screen.getByTestId('where-material-events')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('where-material-events'));
    // On Events the pill goes; the card's count keeps the material, with a way out.
    await waitFor(() => {
      expect(screen.queryByTestId('where-material-events')).toBeNull();
    });
    await fireEvent.press(screen.getByTestId('where-events-clear-material'));
    await waitFor(() => {
      expect(screen.getByText('2 events near you')).toBeTruthy();
    });
  });

  it('records a simple location with type, mode, and locationId', async () => {
    const navigate = jest.fn();
    await renderWithProviders(<WhereScreen />, {
      ports: {
        http: httpForWhere(),
        location: locationPort,
        navigation: { navigate, replace() {}, back() {} },
      },
    });
    await waitFor(() => {
      expect(screen.getByTestId('where-place-simple-1')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('where-place-simple-1'));
    await fireEvent.press(screen.getByTestId('where-record'));
    expect(navigate).toHaveBeenCalledWith(
      '/dropoff/create?type=Food&mode=simple&locationId=simple-1',
    );
  });

  it('locks Record for guests', async () => {
    const onRequireSignIn = jest.fn();
    const navigate = jest.fn();
    await renderWithProviders(
      <WhereScreen guest onRequireSignIn={onRequireSignIn} />,
      {
        ports: {
          http: httpForWhere(),
          location: locationPort,
          navigation: { navigate, replace() {}, back() {} },
        },
      },
    );
    await waitFor(() => {
      expect(screen.getByTestId('where-place-center-1')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('where-place-center-1'));
    await fireEvent.press(screen.getByTestId('where-record'));
    expect(onRequireSignIn).toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('opens directions for the selected place', async () => {
    const openUrl = jest.fn(async () => undefined);
    await renderWithProviders(<WhereScreen />, {
      ports: {
        http: httpForWhere(),
        location: locationPort,
        linking: { openUrl, openSettings: async () => {} },
      },
    });
    await waitFor(() => {
      expect(screen.getByTestId('where-place-center-1')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('where-place-center-1'));
    await fireEvent.press(screen.getByTestId('where-directions'));
    expect(openUrl).toHaveBeenCalled();
  });

  it("hides the points card's search and funnel while Events is showing", async () => {
    await renderWithProviders(<WhereScreen />, {
      ports: { http: httpForWhere(jest.fn()), location: locationPort },
    });
    const actions = await screen.findByTestId('where-points-actions');
    expect(actions.props.style.opacity).toBe(1);
    await fireEvent.press(screen.getByTestId('where-events-card'));
    await waitFor(() => expect(screen.getByTestId('where-points-actions').props.style.opacity).toBe(0));
    expect(screen.getByTestId('where-points-actions').props.pointerEvents).toBe('none');
  });

  it('emails a reminder for a campaign', async () => {
    const onReminder = jest.fn();
    await renderWithProviders(<WhereScreen />, {
      ports: { http: httpForWhere(onReminder), location: locationPort },
    });
    await fireEvent.press(await screen.findByTestId('where-events-card'));
    await waitFor(() => {
      expect(screen.getByTestId('where-place-c1')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('where-place-c1'));
    await fireEvent.press(screen.getByTestId('where-reminder'));
    await waitFor(() => {
      expect(onReminder).toHaveBeenCalled();
    });
  });

  it('locks event reminders for guests', async () => {
    const onRequireSignIn = jest.fn();
    await renderWithProviders(
      <WhereScreen guest onRequireSignIn={onRequireSignIn} />,
      {
        ports: { http: httpForWhere(), location: locationPort },
      },
    );
    await fireEvent.press(await screen.findByTestId('where-events-card'));
    await waitFor(() => {
      expect(screen.getByTestId('where-place-c1')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('where-place-c1'));
    await fireEvent.press(screen.getByTestId('where-reminder'));
    expect(onRequireSignIn).toHaveBeenCalledWith('reminder');
  });

  it("opens an event from ?eventId with its phone, payment note and I'll attend", async () => {
    await renderWithProviders(<WhereScreen type="Food" eventId="c1" />, {
      ports: { http: httpForWhere(), location: locationPort },
    });
    await waitFor(() => expect(screen.getByTestId('where-attend')).toBeTruthy());
    expect(screen.getByText('Community drive')).toBeTruthy();
    expect(screen.getByText('+1 203 555 0100')).toBeTruthy();
    expect(screen.getByText('Free to drop off')).toBeTruthy();
    await waitFor(() => expect(screen.getByText('3 people going')).toBeTruthy());
  });

  it('collapses an event card to its name, when and buttons, and opens it again', async () => {
    await renderWithProviders(<WhereScreen type="Food" eventId="c1" />, {
      ports: { http: httpForWhere(), location: locationPort },
    });
    await waitFor(() => expect(screen.getByTestId('where-attend')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('where-event-collapse'));
    expect(screen.queryByTestId('where-attend')).toBeNull();
    expect(screen.queryByText('+1 203 555 0100')).toBeNull();
    expect(screen.getByText('Community drive')).toBeTruthy();
    expect(screen.getByTestId('where-directions')).toBeTruthy();
    expect(screen.getByTestId('where-sheet-close')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('where-event-title'));
    expect(screen.getByTestId('where-attend')).toBeTruthy();
  });

  it('tells someone outside the mapped states why the map looks empty', async () => {
    await renderWithProviders(<WhereScreen />, {
      ports: { http: httpForWhere(), location: locationPort },
    });
    await waitFor(() => expect(screen.getByTestId('where-coverage-notice')).toBeTruthy());
  });
});
