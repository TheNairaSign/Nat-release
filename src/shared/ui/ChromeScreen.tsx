import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  TextInput,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/shared/theme';

import { KEYBOARD_BEHAVIOR } from '@/shared/ui/keyboard';

/** Room left between a focused field and the top of the keyboard. */
const KEYBOARD_GAP = 16;

export function ChromeScreen({
  children,
  bleed = false,
  fill = false,
  scrollEnabled = true,
}: {
  children: ReactNode;
  bleed?: boolean;
  /** False while a nested map is being dragged, so the page doesn't steal the gesture. */
  scrollEnabled?: boolean;
  /** Let content fill the viewport so a trailing block can be pushed to the
   *  bottom with `marginTop: 'auto'` — the native stand-in for web's fixed
   *  bottom composer on the AI page. */
  fill?: boolean;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const contentRef = useRef<View>(null);
  const offsetY = useRef(0);
  const viewportH = useRef(0);

  /**
   * The browser scrolls a focused field clear of the keyboard; native doesn't, and on
   * edge-to-edge Android the window no longer shrinks for it either. Once the keyboard is
   * up (and the KeyboardAvoidingView has shrunk this page), scroll the focused field, if
   * it's on this page, to just above the keyboard.
   */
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
    if (bleed) return;
    const sub = Keyboard.addListener('keyboardDidShow', () => revealFocused());
    return () => sub.remove();
  }, [bleed, revealFocused]);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    offsetY.current = e.nativeEvent.contentOffset.y;
  }, []);

  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const height = e.nativeEvent.layout.height;
      const shrank = height < viewportH.current;
      viewportH.current = height;
      // The page shrinks for the keyboard after `keyboardDidShow` on Android.
      if (shrank) revealFocused();
    },
    [revealFocused],
  );

  if (bleed) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.color.bg }}>
        {children}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.color.bg }}
      behavior={KEYBOARD_BEHAVIOR}
    >
      <ScrollView
        ref={scrollRef}
        scrollEnabled={scrollEnabled}
        onScroll={onScroll}
        scrollEventThrottle={32}
        onLayout={onLayout}
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1, backgroundColor: theme.color.bg }}
        contentContainerStyle={{
          paddingHorizontal: theme.layout.pagePadX,
          paddingBottom: theme.layout.tabBarReserve + insets.bottom,
          paddingTop: Math.max(theme.layout.headerContentOffset, insets.top),
          maxWidth: theme.layout.appColumnMaxWidth,
          width: '100%',
          alignSelf: 'center',
          ...(fill ? { flexGrow: 1 } : null),
        }}
      >
        <View ref={contentRef} collapsable={false} style={fill ? { flexGrow: 1 } : undefined}>
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
