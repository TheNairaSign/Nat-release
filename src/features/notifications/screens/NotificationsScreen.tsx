import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import {
  NOTIFICATION_CATEGORY,
  categoryOf,
  groupNotifications,
  notificationAgo,
  notificationCounts,
  notificationFilters,
  notificationRoute,
  unreadCount,
  type AppNotification,
  type NotificationCategory,
  type NotificationFilter,
} from '@/core/notifications';
import { useQuery, useQueryClient } from '@/shared/api';
import { useDeveloperMode } from '@/shared/hooks/use-developer-mode';
import { usePorts } from '@/shared/hooks/use-ports';
import { useTheme } from '@/shared/theme';
import { ChromeScreen, ScreenBack, Text } from '@/shared/ui';
import { TruckGlyph } from '@/shared/ui/icons/featherGlyphs';
import { StarGlyph } from '@/shared/ui/icons/glyphs';
import { TrashGlyph } from '@/shared/ui/icons/groceryGlyphs';
import { GROCERY_MANAGER_SVG, SOCIAL_SVG } from '@/shared/ui/icons/homeAppIcons';
import { BellGlyph } from '@/shared/ui/icons/uiGlyphs';

import {
  deleteNotification,
  fetchNotificationPage,
  markAllNotificationsRead,
  markNotificationRead,
  notificationsQueryKey,
  type NotificationPage,
} from '../api/notifications-api';

const ICONS: Record<NotificationCategory, ReactNode> = {
  groceries: <SvgXml xml={GROCERY_MANAGER_SVG} width={19} height={22} />,
  friends: <SvgXml xml={SOCIAL_SVG} width={24} height={20} />,
  rewards: <StarGlyph color="#204C27" size={17} />,
  pickups: <TruckGlyph color="#24408E" size={18} />,
  general: <BellGlyph color="#4A4A4A" size={18} />,
};

export function NotificationsScreen() {
  const theme = useTheme();
  const { http, navigation, notifications, analytics } = usePorts();
  const developer = useDeveloperMode();
  const social = developer.on === true;
  const queryClient = useQueryClient();
  const [pushHint, setPushHint] = useState('');
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [loadingMore, setLoadingMore] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const query = useQuery({
    queryKey: notificationsQueryKey,
    queryFn: () => fetchNotificationPage(http, 1),
  });
  const items = useMemo(
    () => (query.data?.items ?? []).filter((n) => social || categoryOf(n) !== 'friends'),
    [query.data?.items, social],
  );
  const unread = unreadCount(items);
  const counts = useMemo(() => notificationCounts(items), [items]);
  const groups = useMemo(() => groupNotifications(items, filter), [items, filter]);

  useEffect(() => {
    void notifications.setBadgeCount(unread);
  }, [unread, notifications]);

  const update = (change: (list: AppNotification[]) => AppNotification[]) =>
    queryClient.setQueryData<NotificationPage>(notificationsQueryKey, (page) =>
      page ? { ...page, items: change(page.items) } : page,
    );

  async function enablePush() {
    setPushHint('');
    const granted = await notifications.requestPermission();
    setPushHint(granted ? 'Push notifications enabled on this device.' : 'Notification permission was not granted.');
  }

  function open(n: AppNotification) {
    if (!n.read) {
      update((list) => list.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      void markNotificationRead(http, n.id).catch(() => undefined);
    }
    const route = notificationRoute(n);
    analytics.track('notification_open', { category: categoryOf(n), route: route ?? '' });
    if (route) navigation.navigate(route);
  }

  function remove(n: AppNotification) {
    const before = query.data;
    update((list) => list.filter((x) => x.id !== n.id));
    void deleteNotification(http, n.id).catch(() => {
      if (before) queryClient.setQueryData(notificationsQueryKey, before);
      setProblem("Couldn't delete that. Try again.");
    });
  }

  function markAll() {
    const before = query.data;
    update((list) => list.map((x) => ({ ...x, read: true })));
    analytics.track('notifications_mark_all', { count: unread });
    void markAllNotificationsRead(http).catch(() => {
      if (before) queryClient.setQueryData(notificationsQueryKey, before);
      setProblem("Couldn't mark them as read. Try again.");
    });
  }

  async function loadMore() {
    const next = query.data?.nextPage;
    if (!next) return;
    setLoadingMore(true);
    try {
      const page = await fetchNotificationPage(http, next);
      queryClient.setQueryData<NotificationPage>(notificationsQueryKey, (current) => ({
        items: [...(current?.items ?? []), ...page.items],
        nextPage: page.nextPage,
      }));
    } catch {
      setProblem("Couldn't load more. Try again.");
    } finally {
      setLoadingMore(false);
    }
  }

  const loading = query.isPending;

  return (
    <ChromeScreen>
      <ScreenBack onPress={() => navigation.back()} />
      <View style={{ marginTop: 8, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 26, lineHeight: 32, fontFamily: theme.font.semibold, color: '#010B02' }}>Notifications</Text>
          <Text testID="notifications-summary" style={{ marginTop: 4, fontSize: 14, color: 'rgba(30,13,42,0.5)' }}>
            {loading ? 'Loading…' : unread ? `${unread} unread` : "You're all caught up"}
          </Text>
        </View>
        {unread > 0 ? (
          <Pressable
            testID="notifications-mark-all"
            onPress={markAll}
            style={{
              borderRadius: 999,
              backgroundColor: '#ffffff',
              borderWidth: 1,
              borderColor: 'rgba(0,0,0,0.06)',
              paddingHorizontal: 16,
              paddingVertical: 8,
            }}
          >
            <Text style={{ fontSize: 14, fontFamily: theme.font.medium, color: '#1E0D2A' }}>Mark all read</Text>
          </Pressable>
        ) : null}
      </View>
      <Pressable testID="notifications-enable-push" onPress={() => void enablePush()} style={{ marginTop: 8, alignSelf: 'flex-start' }}>
        <Text variant="small" style={{ fontFamily: theme.font.semibold, color: theme.color.forest }}>
          Enable push
        </Text>
      </Pressable>
      {pushHint ? (
        <Text variant="small" muted style={{ marginTop: 4 }}>
          {pushHint}
        </Text>
      ) : null}
      {problem ? (
        <Pressable onPress={() => setProblem(null)} style={{ marginTop: 8, borderRadius: 12, backgroundColor: '#FEE2E2', padding: 10 }}>
          <Text style={{ fontSize: 13, color: '#B91C1C' }}>{problem}</Text>
        </Pressable>
      ) : null}

      <View style={{ marginTop: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {notificationFilters(social).map((f) => {
          const active = filter === f.id;
          const count = counts[f.id];
          if (f.id !== 'all' && f.id !== 'unread' && count === 0 && !active) return null;
          return (
            <Pressable
              key={f.id}
              testID={`notifications-filter-${f.id}`}
              accessibilityState={{ selected: active }}
              onPress={() => setFilter(f.id)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                borderRadius: 999,
                paddingHorizontal: 16,
                paddingVertical: 8,
                backgroundColor: active ? '#111111' : '#ffffff',
                borderWidth: active ? 0 : 1,
                borderColor: 'rgba(0,0,0,0.06)',
              }}
            >
              <Text style={{ fontSize: 14, fontFamily: theme.font.medium, color: active ? '#ffffff' : '#1E0D2A' }}>{f.label}</Text>
              {f.id !== 'all' && count > 0 ? (
                <Text style={{ fontSize: 12, color: active ? 'rgba(255,255,255,0.7)' : 'rgba(30,13,42,0.4)' }}>{count}</Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <View style={{ marginTop: 24, gap: 12 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <View key={i} style={{ height: 76, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.8)' }} />
          ))}
        </View>
      ) : groups.length === 0 ? (
        <View testID="notifications-empty" style={{ marginTop: 64, alignItems: 'center' }}>
          <View style={{ width: 64, height: 64, borderRadius: 22, backgroundColor: '#E6F9B0', alignItems: 'center', justifyContent: 'center' }}>
            <BellGlyph color="#204C27" size={26} />
          </View>
          <Text style={{ marginTop: 16, fontSize: 16, fontFamily: theme.font.semibold, color: '#010B02' }}>
            {filter === 'all' ? 'No notifications yet' : filter === 'unread' ? 'Nothing unread' : 'Nothing here yet'}
          </Text>
          <Text style={{ marginTop: 4, maxWidth: 280, textAlign: 'center', fontSize: 14, color: 'rgba(30,13,42,0.5)' }}>
            {social
              ? 'Reminders about your food, friends sharing things and your rewards show up here.'
              : 'Reminders about your food and your rewards show up here.'}
          </Text>
        </View>
      ) : (
        <View style={{ marginTop: 24, gap: 24 }}>
          {groups.map((group) => (
            <View key={group.label}>
              <Text
                style={{
                  marginBottom: 8,
                  paddingHorizontal: 4,
                  fontSize: 12,
                  letterSpacing: 0.6,
                  textTransform: 'uppercase',
                  fontFamily: theme.font.semibold,
                  color: 'rgba(30,13,42,0.4)',
                }}
              >
                {group.label}
              </Text>
              <View style={{ gap: 8 }}>
                {group.rows.map((n) => {
                  const category = categoryOf(n);
                  const meta = NOTIFICATION_CATEGORY[category];
                  return (
                    <View key={n.id}>
                      <Pressable
                        testID={`notification-${n.id}`}
                        onPress={() => open(n)}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'flex-start',
                          gap: 12,
                          borderRadius: 22,
                          padding: 12,
                          paddingRight: 48,
                          backgroundColor: n.read ? 'rgba(255,255,255,0.6)' : '#ffffff',
                          boxShadow: n.read ? undefined : '0 2px 12px rgba(15,23,42,0.05)',
                        }}
                      >
                        <View
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 16,
                            backgroundColor: meta.tint,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {ICONS[category]}
                        </View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <Text
                              numberOfLines={1}
                              style={{
                                flexShrink: 1,
                                fontSize: 15,
                                fontFamily: n.read ? theme.font.medium : theme.font.semibold,
                                color: n.read ? 'rgba(30,13,42,0.7)' : '#010B02',
                              }}
                            >
                              {n.title}
                            </Text>
                            {!n.read ? (
                              <View
                                testID={`notification-unread-${n.id}`}
                                accessibilityLabel="Unread"
                                style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#9BC53D' }}
                              />
                            ) : null}
                          </View>
                          <Text
                            style={{
                              marginTop: 2,
                              fontSize: 14,
                              lineHeight: 19,
                              color: n.read ? 'rgba(30,13,42,0.45)' : 'rgba(30,13,42,0.7)',
                            }}
                          >
                            {n.message}
                          </Text>
                          <Text style={{ marginTop: 4, fontSize: 12, color: 'rgba(30,13,42,0.35)' }}>
                            {`${meta.label} · ${notificationAgo(n.createdAt)}`}
                          </Text>
                        </View>
                      </Pressable>
                      <Pressable
                        testID={`notification-delete-${n.id}`}
                        accessibilityLabel="Delete notification"
                        onPress={() => remove(n)}
                        style={{
                          position: 'absolute',
                          right: 12,
                          top: 12,
                          width: 32,
                          height: 32,
                          borderRadius: 16,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <TrashGlyph color="rgba(30,13,42,0.35)" size={15} />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            </View>
          ))}
          {query.data?.nextPage ? (
            <View style={{ alignItems: 'center' }}>
              <Pressable
                testID="notifications-more"
                disabled={loadingMore}
                onPress={() => void loadMore()}
                style={{
                  borderRadius: 999,
                  backgroundColor: '#ffffff',
                  borderWidth: 1,
                  borderColor: 'rgba(0,0,0,0.06)',
                  paddingHorizontal: 20,
                  paddingVertical: 10,
                  opacity: loadingMore ? 0.5 : 1,
                }}
              >
                <Text style={{ fontSize: 14, fontFamily: theme.font.medium, color: '#1E0D2A' }}>
                  {loadingMore ? 'Loading…' : 'Show older'}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      )}
    </ChromeScreen>
  );
}
