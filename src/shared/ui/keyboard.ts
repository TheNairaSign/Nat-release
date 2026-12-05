/**
 * Where the top of the keyboard is, in window points.
 *
 * Android: React Native's `screenY` is the bottom of the window's visible area. An
 * edge-to-edge window isn't resized for the keyboard, so on many phones that is still the
 * bottom of the screen, and React Native's KeyboardAvoidingView worked out an overlap of
 * nothing: text boxes stayed under the keyboard. `height` comes from the keyboard's own
 * insets (the keyboard less the navigation bar), so the top is the window's bottom less
 * the keyboard and the navigation bar under it.
 *
 * iOS reports `screenY` as the keyboard's top.
 */
export function keyboardTop(
  metrics: { screenY: number; height: number },
  os: string,
  windowBottom: number,
  bottomInset: number,
): number {
  if (os === 'android') return windowBottom - metrics.height - bottomInset;
  return metrics.screenY;
}

/** How far a view reaching down to `viewBottom` (window points) sits under the keyboard. */
export function keyboardOverlap(viewBottom: number, top: number): number {
  return Math.max(0, Math.round(viewBottom - top));
}
