export type AppNotification = {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read?: boolean;
};

export function formatNotificationDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toDateString();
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
