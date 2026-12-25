import {
  parseChat,
  parseMessage,
  parseUnread,
  parseOverview,
  parseShares,
  parseShare,
  type FriendAskResult,
  type FriendChat,
  type FriendMessage,
  type FriendShare,
  type FriendsOverview,
} from '@/core/friends';
import { assertOk } from '@/shared/api';
import { unwrapDataObject } from '@/shared/api/unwrap';
import type { HttpClient } from '@/shared/ports/http';

/** The friends network's calls (server /api/friends). */
export const friendsKeys = {
  overview: ['friends', 'overview'] as const,
  shares: ['friends', 'shares'] as const,
  mine: ['friends', 'shares', 'mine'] as const,
  unread: ['friends', 'unread'] as const,
  chat: (shareId: string) => ['friends', 'chat', shareId] as const,
};

const data = (body: unknown) => (body && typeof body === 'object' ? (body as { data?: unknown }).data : undefined);

async function call(http: HttpClient, path: string, method: 'GET' | 'POST' | 'DELETE' = 'GET', body?: unknown) {
  const response = await http.request({ path, method, ...(body === undefined ? {} : { body }) });
  assertOk(response.status, response.body);
  return response.body;
}

export async function fetchFriends(http: HttpClient): Promise<FriendsOverview> {
  return parseOverview(unwrapDataObject(await call(http, '/friends')));
}

/** Friends' shares: food soonest to expire first, then things. */
export async function fetchFriendShares(http: HttpClient): Promise<FriendShare[]> {
  return parseShares(data(await call(http, '/friends/shares')));
}

export async function fetchMyShares(http: HttpClient): Promise<FriendShare[]> {
  return parseShares(data(await call(http, '/friends/shares/mine')));
}

/** Ask by email: a request, a friendship if they'd asked too, or an emailed invite. */
export async function askByEmail(http: HttpClient, email: string): Promise<FriendAskResult> {
  const result = unwrapDataObject(await call(http, '/friends/requests', 'POST', { email }));
  const status = result?.status;
  return status === 'friends' || status === 'invited' ? status : 'requested';
}

export async function addByCode(http: HttpClient, code: string): Promise<void> {
  await call(http, '/friends/join', 'POST', { code });
}

export async function answerRequest(http: HttpClient, requestId: string, accept: boolean): Promise<void> {
  await call(http, `/friends/requests/${encodeURIComponent(requestId)}/${accept ? 'accept' : 'decline'}`, 'POST');
}

/** Unfriend, or cancel a request. */
export async function removeFriend(http: HttpClient, userId: string): Promise<void> {
  await call(http, `/friends/${encodeURIComponent(userId)}`, 'DELETE');
}

/** Share a Grocery item (food) or SnapDivert item (thing) with every friend. */
export async function shareWithFriends(
  http: HttpClient,
  source: { groceryItemId: string } | { snapItemId: string },
): Promise<FriendShare | null> {
  return parseShare(data(await call(http, '/friends/shares', 'POST', source)));
}

/** "Save this food" / "I'll take it". */
export async function saveShare(http: HttpClient, shareId: string): Promise<void> {
  await call(http, `/friends/shares/${encodeURIComponent(shareId)}/save`, 'POST');
}

/** Stop sharing it. */
export async function withdrawShare(http: HttpClient, shareId: string): Promise<void> {
  await call(http, `/friends/shares/${encodeURIComponent(shareId)}`, 'DELETE');
}

export async function fetchUnread(http: HttpClient): Promise<{ total: number; byShare: Record<string, number> }> {
  return parseUnread(data(await call(http, '/friends/unread')));
}

export async function fetchChat(http: HttpClient, shareId: string): Promise<FriendChat> {
  return parseChat(data(await call(http, `/friends/shares/${encodeURIComponent(shareId)}/messages`)));
}

export async function sendChatMessage(http: HttpClient, shareId: string, text: string): Promise<FriendMessage | null> {
  return parseMessage(data(await call(http, `/friends/shares/${encodeURIComponent(shareId)}/messages`, 'POST', { text })));
}
