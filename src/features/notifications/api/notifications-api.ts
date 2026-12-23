import { unwrapList } from '@/shared/api/unwrap';
import type { HttpClient } from '@/shared/ports/http';
import { parseCategory, type AppNotification } from '@/core/notifications';
import { assertOk } from '@/shared/api';
import type { DevicePushToken } from '@/shared/ports/notifications';

export const notificationsQueryKey = ['notifications'] as const;

export const NOTIFICATIONS_PAGE_SIZE = 50;

export type NotificationPage = { items: AppNotification[]; nextPage: number | null };

function parseNotification(row: unknown): AppNotification | null {
  if (!row || typeof row !== 'object') return null;
  const item = row as Record<string, unknown>;
  const id = typeof item._id === 'string' ? item._id : typeof item.id === 'string' ? item.id : '';
  if (!id) return null;
  const category = parseCategory(item.category);
  return {
    id,
    title: typeof item.title === 'string' ? item.title : 'Notification',
    message: typeof item.message === 'string' ? item.message : '',
    createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
    read: item.read === true,
    ...(category ? { category } : {}),
    link: typeof item.link === 'string' && item.link ? item.link : null,
  };
}

export async function fetchNotificationPage(http: HttpClient, page: number): Promise<NotificationPage> {
  const response = await http.request({
    path: `/notifications?page=${page}&limit=${NOTIFICATIONS_PAGE_SIZE}`,
    method: 'GET',
  });
  assertOk(response.status, response.body);
  const data =
    response.body && typeof response.body === 'object'
      ? (response.body as { data?: { docs?: unknown; hasNextPage?: unknown; nextPage?: unknown } }).data
      : undefined;
  const rows = Array.isArray(data?.docs) ? data.docs : unwrapList(response.body);
  const items = rows.flatMap((row) => parseNotification(row) ?? []);
  const nextPage = data?.hasNextPage === true && typeof data.nextPage === 'number' ? data.nextPage : null;
  return { items, nextPage };
}

export async function markNotificationRead(http: HttpClient, id: string): Promise<void> {
  const response = await http.request({ path: `/notifications/${encodeURIComponent(id)}`, method: 'PUT' });
  assertOk(response.status, response.body);
}

export async function markAllNotificationsRead(http: HttpClient): Promise<void> {
  const response = await http.request({ path: '/notifications', method: 'PUT' });
  assertOk(response.status, response.body);
}

export async function deleteNotification(http: HttpClient, id: string): Promise<void> {
  const response = await http.request({ path: `/notifications/${encodeURIComponent(id)}`, method: 'DELETE' });
  assertOk(response.status, response.body);
}

export async function registerDevicePushToken(
  http: HttpClient,
  push: DevicePushToken,
): Promise<boolean> {
  const response = await http.request({
    // The member's own account, where the server sends pushes from (Dec 11). The old
    // /user/fcm-token didn't exist, so no phone was ever registered.
    path: '/notifications/push-token',
    method: 'POST',
    body: {
      token: push.token,
      platform: push.platform,
      ...(push.deviceId ? { deviceId: push.deviceId } : {}),
    },
  });
  return response.status >= 200 && response.status < 300;
}
