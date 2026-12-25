import {
  parseCardOrder,
  parseCurbsideItem,
  parseCurbsideItems,
  type CurbsideItem,
  type MapPanelFocus,
} from '@/core/where';
import type { ScanSession } from '@/features/grocery';
import { assertOk } from '@/shared/api';
import { unwrapDataObject } from '@/shared/api/unwrap';
import type { HttpClient } from '@/shared/ports/http';

export const curbsideQueryKey = (lat: number, lng: number) =>
  ['where', 'curbside', Math.round(lat * 20), Math.round(lng * 20)] as const;

export const whereProfileQueryKey = ['where', 'profile'] as const;

function dataOf(body: unknown): unknown {
  return body && typeof body === 'object' && 'data' in body ? (body as { data: unknown }).data : body;
}

export async function fetchCurbsideNearby(
  http: HttpClient,
  latitude: number,
  longitude: number,
): Promise<CurbsideItem[]> {
  const response = await http.request({
    path: `/curbside?latitude=${latitude}&longitude=${longitude}`,
    method: 'GET',
  });
  assertOk(response.status, response.body);
  return parseCurbsideItems(dataOf(response.body));
}

export async function createCurbsideSession(http: HttpClient): Promise<ScanSession> {
  const response = await http.request({ path: '/curbside/session', method: 'POST' });
  assertOk(response.status, response.body);
  const d = unwrapDataObject(response.body) ?? {};
  const upload = (d.upload ?? {}) as Record<string, unknown>;
  const ml = (d.ml ?? {}) as Record<string, unknown>;
  if (typeof upload.url !== 'string' || typeof ml.baseUrl !== 'string' || typeof ml.token !== 'string') {
    throw new Error("Couldn't start the post.");
  }
  return {
    upload: { url: upload.url, fields: (upload.fields ?? {}) as Record<string, string | number> },
    ml: { baseUrl: ml.baseUrl, token: ml.token, expiresAt: String(ml.expiresAt ?? '') },
  };
}

async function itemFrom(response: { status: number; body: unknown }): Promise<CurbsideItem> {
  assertOk(response.status, response.body);
  const item = parseCurbsideItem(dataOf(response.body));
  if (!item) throw new Error('Something went wrong. Try again.');
  return item;
}

export async function createCurbsidePost(
  http: HttpClient,
  body: {
    title: string;
    description: string;
    photos: string[];
    latitude: number;
    longitude: number;
    material: string | null;
  },
): Promise<CurbsideItem> {
  return itemFrom(await http.request({ path: '/curbside', method: 'POST', body }));
}

export async function markCurbsideStillThere(http: HttpClient, id: string): Promise<CurbsideItem> {
  return itemFrom(await http.request({ path: `/curbside/${id}/still-there`, method: 'POST' }));
}

export async function markCurbsideGone(http: HttpClient, id: string): Promise<void> {
  const response = await http.request({ path: `/curbside/${id}/gone`, method: 'POST' });
  assertOk(response.status, response.body);
}

export async function fetchWhereProfile(
  http: HttpClient,
): Promise<{ townId: string | null; cardOrder: MapPanelFocus[] }> {
  const response = await http.request({ path: '/profile', method: 'GET' });
  if (response.status < 200 || response.status >= 300) return { townId: null, cardOrder: [] };
  const user = unwrapDataObject(response.body) ?? {};
  const sub = user.municipalSubscription as { townId?: unknown } | null | undefined;
  const townId =
    (typeof user.municipalTownId === 'string' && user.municipalTownId) ||
    (typeof sub?.townId === 'string' && sub.townId) ||
    null;
  return { townId, cardOrder: parseCardOrder(user.whereCardOrder) };
}

export async function saveWhereCardOrder(http: HttpClient, order: MapPanelFocus[]): Promise<void> {
  const response = await http.request({ path: '/profile/where-cards', method: 'PUT', body: { order } });
  assertOk(response.status, response.body);
}
