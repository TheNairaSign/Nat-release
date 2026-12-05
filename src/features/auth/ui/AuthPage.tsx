import type { ReactNode } from 'react';
import { View, useWindowDimensions } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Screen } from '@/shared/ui/Screen';
import { KeyboardScrollView } from '@/shared/ui/KeyboardScrollView';

export function AuthPage({
  children,
  topRatio,
}: {
  children: ReactNode;
  topRatio?: number;
}) {
  const theme = useTheme();
  const { height } = useWindowDimensions();
  const offset = height * (topRatio ?? theme.layout.signInTopRatio);

  return (
    <Screen padded={false}>
      <KeyboardScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: theme.layout.pagePadX,
            paddingBottom: theme.space[5],
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: theme.layout.authColumnMaxWidth,
              alignSelf: 'center',
              paddingTop: offset,
            }}
          >
            {children}
          </View>
      </KeyboardScrollView>
    </Screen>
  );
}
