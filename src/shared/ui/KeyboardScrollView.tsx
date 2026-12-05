import type { ReactNode } from 'react';
import { View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

/** Room left between a focused field and the top of the keyboard. */
const KEYBOARD_GAP = 16;

/**
 * A page that scrolls, and lifts whatever text box is being typed in above the keyboard,
 * as a browser does: when the keyboard opens, or focus moves to another field, the field
 * is scrolled to just above it (react-native-keyboard-controller).
 */
export function KeyboardScrollView({
  children,
  style,
  innerStyle,
  ...props
}: Omit<ScrollViewProps, 'children'> & {
  children: ReactNode;
  /** Style of the content inside the scroll view's content container. */
  innerStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <KeyboardAwareScrollView
      keyboardShouldPersistTaps="handled"
      bottomOffset={KEYBOARD_GAP}
      {...props}
      style={[{ flex: 1 }, style]}
    >
      <View style={innerStyle}>{children}</View>
    </KeyboardAwareScrollView>
  );
}
