import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/shared/theme';
import { KeyboardScrollView } from '@/shared/ui/KeyboardScrollView';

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

  if (bleed) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.color.bg }}>
        {children}
      </View>
    );
  }

  return (
    <KeyboardScrollView
      scrollEnabled={scrollEnabled}
      style={{ backgroundColor: theme.color.bg }}
      contentContainerStyle={{
        paddingHorizontal: theme.layout.pagePadX,
        paddingBottom: theme.layout.tabBarReserve + insets.bottom,
        // Below the header however tall the status bar is (a notch made it overlap).
        paddingTop: Math.max(theme.layout.headerContentOffset, insets.top + theme.layout.headerBarHeight),
        maxWidth: theme.layout.appColumnMaxWidth,
        width: '100%',
        alignSelf: 'center',
        ...(fill ? { flexGrow: 1 } : null),
      }}
      innerStyle={fill ? { flexGrow: 1 } : undefined}
    >
      {children}
    </KeyboardScrollView>
  );
}
