import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Keyboard,
  LayoutAnimation,
  Platform,
  View,
  type KeyboardEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { keyboardOverlap, keyboardTop } from '@/shared/ui/keyboard';

const SHOW = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
const HIDE = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

/**
 * Makes room for the keyboard: pads its own bottom by however much of it the keyboard
 * covers, so what's inside (a scroll view, a composer at the foot) ends above it.
 *
 * Stands in for React Native's KeyboardAvoidingView, which measures itself against its
 * parent rather than the window and, on edge-to-edge Android, trusts a keyboard position
 * that is often the bottom of the screen (see `keyboardTop`). This one measures itself in
 * the window and, on Android, places the keyboard by its height. Where a window still
 * shrinks for the keyboard (a dialog), the view already ends above it and adds nothing.
 */
export function KeyboardAvoider({
  style,
  children,
}: {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const ref = useRef<View>(null);
  const frame = useSafeAreaFrame();
  const insets = useSafeAreaInsets();
  const windowBottom = frame.y + frame.height;
  const bottomInset = insets.bottom;
  const keyboard = useRef<KeyboardEvent | null>(null);
  const [pad, setPad] = useState(0);
  const padRef = useRef(0);

  const update = useCallback(() => {
    const event = keyboard.current;
    const apply = (next: number) => {
      if (next === padRef.current) return;
      padRef.current = next;
      LayoutAnimation.configureNext({
        duration: Math.max(10, event?.duration || 200),
        update: { type: LayoutAnimation.Types.keyboard ?? LayoutAnimation.Types.easeInEaseOut },
      });
      setPad(next);
    };
    if (!event) {
      apply(0);
      return;
    }
    const top = keyboardTop(event.endCoordinates, Platform.OS, windowBottom, bottomInset);
    // The padding is inside the view, so its frame (and this measurement) doesn't change with it.
    ref.current?.measureInWindow((_x, y, _w, h) => apply(keyboardOverlap(y + h, top)));
  }, [windowBottom, bottomInset]);

  useEffect(() => {
    const subs = [
      Keyboard.addListener(SHOW, (event) => {
        keyboard.current = event;
        update();
      }),
      Keyboard.addListener(HIDE, () => {
        keyboard.current = null;
        update();
      }),
    ];
    return () => subs.forEach((sub) => sub.remove());
  }, [update]);

  return (
    <View
      ref={ref}
      collapsable={false}
      onLayout={update}
      style={[style, { paddingBottom: pad }]}
    >
      {children}
    </View>
  );
}
