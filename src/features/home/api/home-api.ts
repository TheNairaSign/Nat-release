import { z } from 'zod';

import { parseGroceryItem, soonestFirst, type GroceryItem } from '@/core/grocery';
import { NEARBY_EVENTS_M, happensThisWeek } from '@/core/home';
import { parseBinTips, type SavedBinTip } from '@/core/town';
import { fetchDisposeChips } from '@/shared/api/dispose-chips';
import { unwrapDataObject, unwrapList } from '@/shared/api/unwrap';
import type { HttpClient } from '@/shared/ports/http';

const profileSchema = z
  .object({
    firstName: z.string().optional(),
    carbonUnits: z.union([z.number(), z.string()]).optional(),
    homeCarbonUnits: z.union([z.number(), z.string()]).optional(),
    isEmailVerified: z.boolean().optional(),
    phoneNumber: z.string().nullable().optional(),
    municipalTownId: z.string().nullable().optional(),
    municipalSubscription: z
      .object({ townId: z.string().nullable().optional() })
      .passthrough()
      .nullable()
      .optional(),
    savedBinTips: z.unknown().optional(),
  })
  .passthrough();

export type HomeProfile = {
  firstName?: string;
  carbonUnits: number;
  isEmailVerified: boolean;
  phoneNumber: string | null;
  /** The town they subscribed to (or added) on its map link (Dec 10 meeting). */
  townId: string | null;
  binTips: SavedBinTip[];
  ready: boolean;
};

export type PublicTown = { id: string; name: string };

export const publicTownsQueryKey = ['home', 'towns'] as const;

/** The towns with a NatCycle map, to name the one a member subscribed to. */
export async function fetchPublicTowns(http: HttpClient): Promise<PublicTown[]> {
  const response = await http.request({ path: '/municipal/public/towns', method: 'GET' });
  if (response.status < 200 || response.status >= 300) return [];
  const towns = (unwrapDataObject(response.body) as { towns?: unknown } | null)?.towns;
  if (!Array.isArray(towns)) return [];
  return towns.flatMap((t): PublicTown[] => {
    const row = t as { id?: unknown; name?: unknown };
    return typeof row.id === 'string' && typeof row.name === 'string' ? [{ id: row.id, name: row.name }] : [];
  });
}

export const homeProfileQueryKey = ['home', 'profile'] as const;
export const homeMaterialsQueryKey = ['home', 'materials'] as const;


export async function fetchHomeProfile(http: HttpClient): Promise<HomeProfile> {
  const response = await http.request({ path: '/profile', method: 'GET' });
  if (response.status < 200 || response.status >= 300) {
    return {
      carbonUnits: 0,
      isEmailVerified: true,
      phoneNumber: null,
      townId: null,
      binTips: [],
      ready: false,
    };
  }
  // `GET /profile` answers `{ data: { ...user } }`. Web unwraps twice —
  // axios `response.data`, then `res.data` in Dashboard.tsx:66-67 — so the user
  // fields live one level down. Parsing the envelope instead silently yields a
  // profile of all-undefined (every schema field is optional), which is how the
  // dashboard lost its Carbon Units, greeting name and email-verified flag.
  const parsed = profileSchema.safeParse(unwrapDataObject(response.body) ?? {});
  if (!parsed.success) {
    return {
      carbonUnits: 0,
      isEmailVerified: true,
      phoneNumber: null,
      townId: null,
      binTips: [],
      ready: false,
    };
  }
  const dto = parsed.data;
  return {
    firstName: dto.firstName,
    // Everything they've earned: drop-offs plus home diversion (web totalCarbonUnits).
    carbonUnits:
      (Number(dto.carbonUnits ?? 0) || 0) + (Number(dto.homeCarbonUnits ?? 0) || 0),
    isEmailVerified: dto.isEmailVerified === true,
    phoneNumber: dto.phoneNumber ?? null,
    townId: dto.municipalTownId || dto.municipalSubscription?.townId || null,
    binTips: parseBinTips(dto.savedBinTips),
    ready: true,
  };
}

export { fetchDisposeChips };


export async function requestHomeOtp(http: HttpClient): Promise<boolean> {
  const response = await http.request({
    path: '/auth/request-otp',
    method: 'GET',
  });
  return response.status >= 200 && response.status < 300;
}

export const homeGroceriesQueryKey = ['home', 'groceries'] as const;

/**
 * The member's groceries still in the list, soonest expiry first (web
 * useActiveGroceries). Empty when they can't be loaded: Home carries on without them.
 */
export async function fetchActiveGroceries(http: HttpClient): Promise<GroceryItem[]> {
  try {
    const response = await http.request({ path: '/grocery/items?status=active' });
    if (response.status >= 300) return [];
    return soonestFirst(
      unwrapList(response.body).flatMap((row) => {
        const item = parseGroceryItem(row);
        return item ? [item] : [];
      }),
    );
  } catch {
    return [];
  }
}

export const homeEventsQueryKey = ['home', 'events-this-week'] as const;

export async function fetchEventsThisWeek(
  http: HttpClient,
  here: { latitude: number; longitude: number } | null,
): Promise<number> {
  if (!here) return 0;
  try {
    const response = await http.request({
      path: `/campaigns/map?latitude=${here.latitude}&longitude=${here.longitude}&radius=${NEARBY_EVENTS_M}&limit=200`,
    });
    if (response.status < 200 || response.status >= 300) return 0;
    return unwrapList(response.body).filter((e) => happensThisWeek(e as Parameters<typeof happensThisWeek>[0])).length;
  } catch {
    return 0;
  }
}
