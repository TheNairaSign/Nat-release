import { fireEvent, render, screen } from '@testing-library/react-native';

import type { MarkerSpec } from '@/core/where';
import { MapMarkerPin } from '@/features/where/ui/MapMarkerPin';

const spec = {
  shape: 'squircle',
  color: { bg: '#FF8800', ring: '#FFB000', glowRgb: '255,136,0' },
  glyph: 'books',
  iconUrl: 'https://res.cloudinary.com/x/image/upload/books.png',
  glyphColor: '#FFFFFF',
  glyphSize: 20,
  width: 34,
  height: 34,
  opacity: 1,
  showRing: false,
  secondary: null,
} as unknown as MarkerSpec;

describe('MapMarkerPin', () => {
  it("shows the built-in glyph when the URS icon can't load", async () => {
    await render(<MapMarkerPin spec={spec} />);
    await fireEvent(screen.getByTestId('where-pin-urs-icon'), 'error');
    expect(screen.queryByTestId('where-pin-urs-icon')).toBeNull();
  });
});
