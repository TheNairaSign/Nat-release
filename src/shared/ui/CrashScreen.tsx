import { Pressable, Text, View } from 'react-native';

/**
 * What a screen shows when it crashes, in place of a blank page (Dec 8: "Making new
 * recipes, screen goes blank"). It names the error, so a screenshot says what broke,
 * and Try again draws the screen afresh. Plain React Native only: it stands in for the
 * whole app, providers and theme included.
 */
export function CrashScreen({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  return (
    <View
      testID="crash-screen"
      style={{ flex: 1, backgroundColor: '#ffffff', justifyContent: 'center', padding: 24 }}
    >
      <Text style={{ fontSize: 20, fontWeight: '700', color: '#010B02', textAlign: 'center' }}>
        Something went wrong
      </Text>
      <Text style={{ marginTop: 8, fontSize: 14, color: '#475569', textAlign: 'center' }}>
        Tap Try again. If it keeps happening, send us a screenshot of this page.
      </Text>
      <Text
        selectable
        style={{ marginTop: 16, fontSize: 12, color: '#94A3B8', textAlign: 'center' }}
      >
        {error.message || String(error)}
      </Text>
      <Pressable
        testID="crash-retry"
        accessibilityRole="button"
        onPress={() => void retry()}
        style={{
          marginTop: 24,
          alignSelf: 'center',
          borderRadius: 999,
          backgroundColor: '#D3FD5D',
          paddingHorizontal: 24,
          paddingVertical: 12,
        }}
      >
        <Text style={{ fontSize: 15, fontWeight: '600', color: '#010B02' }}>Try again</Text>
      </Pressable>
    </View>
  );
}
