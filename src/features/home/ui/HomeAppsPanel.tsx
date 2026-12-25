import type { ReactNode } from 'react';
import { Dimensions, Pressable, ScrollView, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { dueThisWeek, type GroceryItem } from '@/core/grocery';
import { useTheme } from '@/shared/theme';
import { Text } from '@/shared/ui';
import {
  EVENTS_BIN_SVG,
  GROCERY_MANAGER_SVG,
  SNAPDIVERT_SVG,
  SOCIAL_SVG,
  WHERE_MAP_SVG,
} from '@/shared/ui/icons/homeAppIcons';

type Glance =
  | { state: 'loading' }
  | { state: 'empty' }
  | { state: 'calm' }
  | { state: 'due'; count: number };

export function groceryGlance(items: GroceryItem[] | null): Glance {
  if (items === null) return { state: 'loading' };
  if (items.length === 0) return { state: 'empty' };
  const count = dueThisWeek(items).reduce((sum, item) => sum + (item.quantity ?? 1), 0);
  return count > 0 ? { state: 'due', count } : { state: 'calm' };
}

const PANEL_TOP = Math.min(64, Math.max(40, Dimensions.get('window').height * 0.07));

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

function Badge({ count }: { count: number }) {
  const theme = useTheme();
  return (
    <View
      testID="app-badge"
      style={{
        position: 'absolute',
        top: -12,
        right: -11,
        zIndex: 10,
        height: 28,
        minWidth: 28,
        paddingHorizontal: 4,
        borderRadius: 14,
        backgroundColor: '#DC3545',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontSize: 14, lineHeight: 16, fontFamily: theme.font.medium, color: '#FFFFFF' }}>
        {count > 99 ? '99+' : count}
      </Text>
    </View>
  );
}

function Bubble({ text, tint }: { text: string; tint: string }) {
  return (
    <View
      testID="app-bubble"
      style={{
        position: 'absolute',
        bottom: '100%',
        marginBottom: 20,
        left: -4,
        zIndex: 10,
        width: 104,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.06)',
        paddingHorizontal: 6,
        paddingVertical: 4,
        backgroundColor: tint,
      }}
    >
      <Text style={{ fontSize: 11, lineHeight: 13, color: '#010B02' }}>{text}</Text>
      <View
        style={{
          position: 'absolute',
          bottom: -8,
          left: 6,
          width: 0,
          height: 0,
          borderLeftWidth: 1,
          borderRightWidth: 8,
          borderTopWidth: 8,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderTopColor: tint,
        }}
      />
    </View>
  );
}

function AppTile({
  testID,
  tile,
  icon,
  label,
  badge,
  bubble,
  bubbleTint = '#F6F6F2',
  onPress,
}: {
  testID: string;
  tile: string;
  icon: ReactNode;
  label: string;
  badge?: number;
  bubble?: string | null;
  bubbleTint?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityLabel={label.replace('\n', ' ')}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 62,
        alignItems: 'center',
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      {bubble ? <Bubble text={bubble} tint={bubbleTint} /> : null}
      <View
        style={{
          width: 62,
          height: 62,
          borderRadius: 22,
          backgroundColor: tile,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {icon}
        {badge ? <Badge count={badge} /> : null}
      </View>
      <Text
        style={{
          marginTop: 9,
          width: 76,
          fontSize: 11,
          lineHeight: 12,
          color: 'rgba(30,13,42,0.3)',
          textAlign: 'center',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function HomeAppsPanel({
  groceries,
  eventsThisWeek,
  showSnapDivert,
  showSocial,
  onTile,
  onGrocery,
  onSnapDivert,
  onEvents,
  onSocial,
  onWhere,
  children,
}: {
  groceries: GroceryItem[] | null;
  eventsThisWeek: number;
  showSnapDivert: boolean;
  showSocial: boolean;
  onTile: (tile: string) => void;
  onGrocery: () => void;
  onSnapDivert: () => void;
  onEvents: () => void;
  onSocial: () => void;
  onWhere: () => void;
  children?: ReactNode;
}) {
  const glance = groceryGlance(groceries);
  const due = glance.state === 'due' ? glance.count : 0;
  const tap = (tile: string, go: () => void) => () => {
    onTile(tile);
    go();
  };
  const spread = !showSnapDivert;

  return (
    <View testID="home-apps-panel" style={{ marginTop: PANEL_TOP - 40, marginHorizontal: -8 }}>
      <View
        style={{
          position: 'absolute',
          top: 40,
          left: 0,
          right: 0,
          bottom: 0,
          borderRadius: 40,
          backgroundColor: '#FFFFFF',
        }}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 26,
          paddingTop: 64,
          paddingBottom: 4,
          gap: 29,
          ...(spread ? { flexGrow: 1, justifyContent: 'space-between' } : null),
        }}
      >
        <AppTile
          testID="home-app-grocery"
          tile="#FFDDB0"
          icon={<SvgXml xml={GROCERY_MANAGER_SVG} width={28} height={33} />}
          label={'Grocery\nmanager'}
          badge={due || undefined}
          bubble={due ? `${due} ${plural(due, 'item is', 'items are')} expiring` : null}
          bubbleTint="#F8F6EE"
          onPress={tap('grocery', onGrocery)}
        />
        {showSnapDivert ? (
          <AppTile
            testID="home-app-snapdivert"
            tile="#D1E1FF"
            icon={<SvgXml xml={SNAPDIVERT_SVG} width={41} height={34} />}
            label="SnapDivert"
            onPress={tap('snapdivert', onSnapDivert)}
          />
        ) : null}
        <AppTile
          testID="home-app-events"
          tile="#C3F2C9"
          icon={<SvgXml xml={EVENTS_BIN_SVG} width={26} height={28} />}
          label="Events"
          badge={eventsThisWeek || undefined}
          bubble={
            eventsThisWeek
              ? `${eventsThisWeek} nearby ${plural(eventsThisWeek, 'event', 'events')} this wk.`
              : null
          }
          bubbleTint="#EEF6EF"
          onPress={tap('events', onEvents)}
        />
        {showSocial ? (
          <AppTile
            testID="home-app-social"
            tile="#EBC9DC"
            icon={<SvgXml xml={SOCIAL_SVG} width={36} height={30} />}
            label="social"
            onPress={tap('social', onSocial)}
          />
        ) : null}
        <AppTile
          testID="home-app-where"
          tile="#E6F9B0"
          icon={<SvgXml xml={WHERE_MAP_SVG} width={28} height={28} />}
          label="Where"
          onPress={tap('where', onWhere)}
        />
      </ScrollView>
      <View style={{ paddingBottom: 24 }}>{children}</View>
    </View>
  );
}
