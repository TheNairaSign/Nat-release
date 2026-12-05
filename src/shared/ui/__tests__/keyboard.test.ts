import { keyboardOverlap, keyboardTop } from '@/shared/ui/keyboard';

describe('keyboardTop', () => {
  it('places the keyboard by its height on Android, not by screenY', () => {
    // Edge-to-edge: screenY is still the bottom of the screen (800), which used to give
    // an overlap of nothing. 300 of keyboard above a 48pt navigation bar.
    expect(keyboardTop({ screenY: 800, height: 300 }, 'android', 800, 48)).toBe(452);
  });

  it('trusts screenY on iOS', () => {
    expect(keyboardTop({ screenY: 500, height: 336 }, 'ios', 844, 34)).toBe(500);
  });
});

describe('keyboardOverlap', () => {
  it('is how far the view reaches under the keyboard', () => {
    expect(keyboardOverlap(800, 452)).toBe(348);
  });

  it('is nothing for a view that ends above it (a window that shrank)', () => {
    expect(keyboardOverlap(440, 452)).toBe(0);
  });
});
