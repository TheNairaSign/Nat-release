/**
 * How every KeyboardAvoidingView makes room for the keyboard, on both platforms.
 *
 * Expo apps are edge-to-edge on Android, so the window no longer shrinks for the keyboard
 * and a view without a `behavior` stays underneath it (docs.expo.dev/guides/keyboard-handling).
 * The view works out the overlap from its own frame, so where a window does still shrink
 * (some modals) it adds nothing.
 */
export const KEYBOARD_BEHAVIOR = 'padding' as const;
