export type NotificationCategory = 'rewards' | 'pickups' | 'groceries' | 'friends' | 'general';

export type AppNotification = {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read?: boolean;
  category?: NotificationCategory;
  link?: string | null;
};

export type NotificationFilter = 'all' | 'unread' | Exclude<NotificationCategory, 'general'>;

export const NOTIFICATION_CATEGORY: Record<NotificationCategory, { label: string; tint: string; link: string | null }> = {
  groceries: { label: 'Groceries', tint: '#FFDDB0', link: '/grocery/history' },
  friends: { label: 'Friends', tint: '#EBC9DC', link: '/friends' },
  rewards: { label: 'Rewards', tint: '#E6F9B0', link: '/impact' },
  pickups: { label: 'Pick-ups', tint: '#D1E1FF', link: null },
  general: { label: 'NatCycle', tint: '#EEF0EE', link: null },
};

const ALL_FILTERS: { id: NotificationFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'groceries', label: 'Groceries' },
  { id: 'friends', label: 'Friends' },
  { id: 'rewards', label: 'Rewards' },
  { id: 'pickups', label: 'Pick-ups' },
];

export const notificationFilters = (social: boolean) => ALL_FILTERS.filter((f) => social || f.id !== 'friends');

const CATEGORIES: NotificationCategory[] = ['rewards', 'pickups', 'groceries', 'friends', 'general'];

export function parseCategory(raw: unknown): NotificationCategory | undefined {
  return CATEGORIES.find((c) => c === raw);
}

export function categoryOf(n: AppNotification): NotificationCategory {
  if (n.category && n.category !== 'general') return n.category;
  const text = `${n.title} ${n.message}`;
  if (/expire|expiring|grocer/i.test(text)) return 'groceries';
  if (/friend|shared with| wants it|\babout\b/i.test(n.title)) return 'friends';
  if (/pick ?up/i.test(text)) return 'pickups';
  if (/point|reward|carbon unit/i.test(text)) return 'rewards';
  return 'general';
}

const APP_ROUTES = ['/friends', '/grocery', '/impact', '/home', '/where', '/campaigns', '/snapdivert', '/town-bins'];

export function notificationRoute(n: AppNotification): string | null {
  const link = n.link || NOTIFICATION_CATEGORY[categoryOf(n)].link;
  if (!link) return null;
  return APP_ROUTES.some((p) => link === p || link.startsWith(`${p}/`) || link.startsWith(`${p}?`)) ? link : null;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function notificationGroup(createdAt: string, now = new Date()): string {
  const today = startOfDay(now);
  const day = startOfDay(new Date(createdAt));
  if (day >= today) return 'Today';
  if (day >= today - DAY_MS) return 'Yesterday';
  if (day >= today - 6 * DAY_MS) return 'This week';
  return 'Earlier';
}

export function notificationAgo(createdAt: string, now = Date.now()): string {
  const min = Math.round((now - new Date(createdAt).getTime()) / 60000);
  if (min < 1) return 'now';
  if (min < 60) return `${min}m`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function notificationCounts(items: AppNotification[]): Record<NotificationFilter, number> {
  const counts: Record<NotificationFilter, number> = { all: items.length, unread: 0, groceries: 0, friends: 0, rewards: 0, pickups: 0 };
  for (const n of items) {
    if (!n.read) counts.unread += 1;
    const cat = categoryOf(n);
    if (cat !== 'general') counts[cat] += 1;
  }
  return counts;
}

export function groupNotifications(
  items: AppNotification[],
  filter: NotificationFilter,
  now = new Date(),
): { label: string; rows: AppNotification[] }[] {
  const shown = items.filter((n) => (filter === 'all' ? true : filter === 'unread' ? !n.read : categoryOf(n) === filter));
  const out: { label: string; rows: AppNotification[] }[] = [];
  for (const n of shown) {
    const label = notificationGroup(n.createdAt, now);
    const last = out[out.length - 1];
    if (last && last.label === label) last.rows.push(n);
    else out.push({ label, rows: [n] });
  }
  return out;
}

export function unreadCount(items: AppNotification[]): number {
  return items.filter((item) => item.read === false).length;
}

export function pushRoute(data: Record<string, unknown> | null | undefined): string | null {
  if (!data) return null;
  const shareId = typeof data.shareId === 'string' ? data.shareId : '';
  if (data.screen === 'friends-chat' && shareId) return `/friends/chat/${encodeURIComponent(shareId)}`;
  if (data.type === 'friends' || data.screen === 'friends') return '/friends';
  return null;
}
