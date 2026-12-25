import {
  categoryOf,
  groupNotifications,
  notificationAgo,
  notificationCounts,
  notificationFilters,
  notificationRoute,
  unreadCount,
  type AppNotification,
} from '@/core/notifications';

const NOW = new Date('2026-12-20T12:00:00');
const n = (id: string, over: Partial<AppNotification>): AppNotification => ({
  id,
  title: 'Hello',
  message: '',
  createdAt: NOW.toISOString(),
  read: false,
  ...over,
});

describe('notifications', () => {
  it('sorts each into a category, from the server or from its words, as web', () => {
    expect(categoryOf(n('a', { category: 'friends' }))).toBe('friends');
    expect(categoryOf(n('b', { message: 'Your milk is expiring tomorrow' }))).toBe('groceries');
    expect(categoryOf(n('c', { title: 'Shared with friends' }))).toBe('friends');
    expect(categoryOf(n('d', { message: 'Your pickup is booked' }))).toBe('pickups');
    expect(categoryOf(n('e', { message: 'You earned 20 points' }))).toBe('rewards');
    expect(categoryOf(n('f', {}))).toBe('general');
  });

  it('opens the screen it is about, and nothing the app does not have', () => {
    expect(notificationRoute(n('a', { link: '/friends/chat/s1' }))).toBe('/friends/chat/s1');
    expect(notificationRoute(n('b', { message: 'expiring soon' }))).toBe('/grocery/history');
    expect(notificationRoute(n('c', { message: 'You earned points' }))).toBe('/impact');
    expect(notificationRoute(n('d', { message: 'Your pick up is booked' }))).toBeNull();
    expect(notificationRoute(n('e', { link: '/admin/users' }))).toBeNull();
  });

  it('groups by day, filters, and counts', () => {
    const items = [
      n('a', { category: 'groceries' }),
      n('b', { category: 'friends', read: true, createdAt: new Date('2026-12-19T09:00:00').toISOString() }),
      n('c', { category: 'rewards', createdAt: new Date('2026-12-16T09:00:00').toISOString() }),
      n('d', { createdAt: new Date('2026-11-01T09:00:00').toISOString() }),
    ];
    expect(groupNotifications(items, 'all', NOW).map((g) => `${g.label}:${g.rows.length}`)).toEqual([
      'Today:1',
      'Yesterday:1',
      'This week:1',
      'Earlier:1',
    ]);
    expect(groupNotifications(items, 'unread', NOW).flatMap((g) => g.rows.map((r) => r.id))).toEqual(['a', 'c', 'd']);
    expect(groupNotifications(items, 'friends', NOW).flatMap((g) => g.rows.map((r) => r.id))).toEqual(['b']);
    expect(notificationCounts(items)).toEqual({ all: 4, unread: 3, groceries: 1, friends: 1, rewards: 1, pickups: 0 });
    expect(unreadCount(items)).toBe(3);
    expect(notificationFilters(false).map((f) => f.id)).not.toContain('friends');
    expect(notificationAgo(new Date(NOW.getTime() - 3 * 3600_000).toISOString(), NOW.getTime())).toBe('3h');
  });
});
