import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

/**
 * Makes room for the keyboard: pads its own bottom by however much of it the keyboard
 * covers, so what's inside (a scroll view, a composer at the foot) ends above it.
 *
 * react-native-keyboard-controller's view, not React Native's: on edge-to-edge Android,
 * React Native placed the keyboard by `screenY`, which is often the bottom of the screen,
 * so it made no room and text boxes stayed under the keyboard. The library follows the
 * keyboard's own insets, frame by frame, on both platforms (Expo's keyboard guide).
 */
export function KeyboardAvoider({
  style,
  children,
}: {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  return (
    <KeyboardAvoidingView behavior="padding" style={style}>
      {children}
    </KeyboardAvoidingView>
  );
}
