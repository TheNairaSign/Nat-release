import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { TownBinScannerScreen } from '@/features/town';
import { renderWithProviders } from '@/test/render';

/* eslint-disable @typescript-eslint/no-require-imports */
jest.mock('@/shared/ui/CameraViewfinder', () => {
  const React = require('react');
  const { View } = require('react-native');
  const photo = { base64: 'abc', mimeType: 'image/jpeg', uri: 'file://snap.jpg' };
  return {
    preparePhoto: async () => photo,
    CameraViewfinder: React.forwardRef(function Fake(_props: object, ref: unknown) {
      React.useImperativeHandle(ref, () => ({ capture: async () => photo }));
      return React.createElement(View, { testID: 'fake-viewfinder' });
    }),
  };
});
/* eslint-enable @typescript-eslint/no-require-imports */

const BINS = [
  { _id: 'blue', name: 'Blue Bin', color: '#2563eb', materials: [{ material: 'plastic' }] },
  { _id: 'brown', name: 'Brown bin', color: '#8B5A2B', materials: [{ material: 'organics' }] },
];

function http() {
  return {
    request: async ({ path }: { path: string }) => {
      if (path === '/profile') return { status: 200, body: { data: { firstName: 'Ada', municipalTownId: 'h' } } };
      if (path.startsWith('/municipal/public/towns')) {
        return { status: 200, body: { data: { towns: [{ id: 'h', name: 'Hamden', hasBins: true, latitude: 41.3, longitude: -72.9 }] } } };
      }
      if (path === '/municipal/public/h/bins') return { status: 200, body: { data: { bins: BINS, notes: '' } } };
      if (path === '/snapdivert/session') {
        return { status: 200, body: { data: { upload: { url: 'https://cloud/upload', fields: {} }, ml: { baseUrl: 'https://ml', token: 't', expiresAt: '' } } } };
      }
      if (path === 'https://cloud/upload') return { status: 200, body: { secure_url: 'https://img/snap.jpg' } };
      if (path === 'https://ml/v1/snaps/identify') {
        return {
          status: 200,
          body: {
            items: [
              { tag: 1, label: 'bottle', material: 'plastic', box: { x_min: 0.1, y_min: 0.1, x_max: 0.4, y_max: 0.4 } },
              { tag: 2, label: 'banana peel', material: 'food', box: { x_min: 0.5, y_min: 0.5, x_max: 0.8, y_max: 0.8 } },
              { tag: 3, label: 'mug', material: 'ceramic', box: { x_min: 0.6, y_min: 0.1, x_max: 0.9, y_max: 0.3 } },
            ],
          },
        };
      }
      return { status: 200, body: {} };
    },
  };
}

describe('Town bin scanner', () => {
  it('sorts a photo into the town bins, not accepted last', async () => {
    await renderWithProviders(<TownBinScannerScreen />, { ports: { http: http() } });
    await waitFor(() => expect(screen.getByText('Hamden Bin manager')).toBeTruthy());
    expect(screen.getByText('Hi Ada, what are you trashing?')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('town-shutter'));
    await waitFor(() => expect(screen.getAllByTestId('town-bin-group')).toHaveLength(3));
    expect(screen.getByText('Blue Bin')).toBeTruthy();
    expect(screen.getByText('Brown bin')).toBeTruthy();
    expect(screen.getByText('Not accepted')).toBeTruthy();
    expect(screen.getByText('mug')).toBeTruthy();
  });
});
