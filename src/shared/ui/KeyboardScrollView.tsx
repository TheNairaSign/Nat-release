import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import {
  Keyboard,
  ScrollView,
  TextInput,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { KeyboardAvoider } from '@/shared/ui/KeyboardAvoider';

/** Room left between a focused field and the top of the keyboard. */
const KEYBOARD_GAP = 16;

/**
 * A page that scrolls, and lifts whatever text box is being typed in above the keyboard.
 *
 * The browser scrolls a focused field clear of the keyboard; native doesn't. Once the
 * keyboard is up and the page has made room for it (KeyboardAvoider), the focused field,
 * if it's on this page, is scrolled to just above the keyboard.
 */
export function KeyboardScrollView({
  children,
  style,
  innerStyle,
  ...props
}: Omit<ScrollViewProps, 'children' | 'onScroll' | 'onLayout'> & {
  children: ReactNode;
  /** Style of the content inside the scroll view's content container. */
  innerStyle?: StyleProp<ViewStyle>;
}) {
  const scrollRef = useRef<ScrollView>(null);
  const contentRef = useRef<View>(null);
  const offsetY = useRef(0);
  const viewportH = useRef(0);

  const revealFocused = useCallback(() => {
    const input = TextInput.State.currentlyFocusedInput();
    const content = contentRef.current;
    if (!input || !content || !Keyboard.isVisible()) return;
    input.measureLayout(
      content,
      (_x, y, _w, h) => {
        const bottom = y + h + KEYBOARD_GAP;
        if (bottom > offsetY.current + viewportH.current) {
          scrollRef.current?.scrollTo({ y: bottom - viewportH.current, animated: true });
        } else if (y < offsetY.current) {
          scrollRef.current?.scrollTo({ y: Math.max(0, y - KEYBOARD_GAP), animated: true });
        }
      },
      // Not on this page (another tab, or a sheet): nothing to do.
      () => {},
    );
  }, []);

  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => revealFocused());
    return () => sub.remove();
  }, [revealFocused]);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    offsetY.current = e.nativeEvent.contentOffset.y;
  }, []);

  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const height = e.nativeEvent.layout.height;
      const shrank = height < viewportH.current;
      viewportH.current = height;
      // The page makes room for the keyboard just after it opens.
      if (shrank) revealFocused();
    },
    [revealFocused],
  );

  return (
    <KeyboardAvoider style={[{ flex: 1 }, style]}>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={32}
        {...props}
        style={{ flex: 1 }}
        onScroll={onScroll}
        onLayout={onLayout}
      >
        <View ref={contentRef} collapsable={false} style={innerStyle}>
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoider>
  );
}
