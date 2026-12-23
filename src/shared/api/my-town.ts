import {
  pickMyTown,
  type MyTown,
  type SavedBinTip,
  type TownBin,
  type TownBinMaterial,
  type TownListing,
} from '@/core/town';
import type { HttpClient } from '@/shared/ports/http';

import { unwrapDataObject } from './unwrap';

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

function parseListing(row: unknown): TownListing | null {
  const t = row as Record<string, unknown> | null;
  if (!t || typeof t.id !== 'string' || typeof t.name !== 'string') return null;
  return {
    id: t.id,
    name: t.name,
    logo: typeof t.logo === 'string' && t.logo ? t.logo : null,
    hasBins: t.hasBins === true,
    latitude: num(t.latitude),
    longitude: num(t.longitude),
    verified: t.verified === true,
  };
}

function parseMaterial(row: unknown): TownBinMaterial | null {
  const m = row as Record<string, unknown> | null;
  if (!m || typeof m.material !== 'string' || !m.material.trim()) return null;
  return {
    material: m.material,
    ...(Array.isArray(m.shapes) ? { shapes: m.shapes.filter((s): s is string => typeof s === 'string') } : {}),
    ...(typeof m.instruction === 'string' ? { instruction: m.instruction } : {}),
    ...(m.accepted === false ? { accepted: false } : {}),
  };
}

function parseBin(row: unknown): TownBin | null {
  const b = row as Record<string, unknown> | null;
  if (!b || typeof b._id !== 'string' || typeof b.name !== 'string') return null;
  if (b.isActive === false) return null;
  return {
    _id: b._id,
    name: b.name,
    color: str(b.color) || '#9CA3AF',
    photoUrl: str((b.photo as Record<string, unknown> | null | undefined)?.url) || null,
    materials: Array.isArray(b.materials)
      ? b.materials.flatMap((m) => {
          const parsed = parseMaterial(m);
          return parsed ? [parsed] : [];
        })
      : [],
  };
}

async function fetchTownListings(http: HttpClient, include: string | null): Promise<TownListing[]> {
  const path = include
    ? `/municipal/public/towns?include=${encodeURIComponent(include)}`
    : '/municipal/public/towns';
  const response = await http.request({ path, method: 'GET' });
  if (response.status < 200 || response.status >= 300) return [];
  const towns = unwrapDataObject(response.body)?.towns;
  if (!Array.isArray(towns)) return [];
  return towns.flatMap((t) => {
    const parsed = parseListing(t);
    return parsed ? [parsed] : [];
  });
}

export const myTownQueryKey = (chosenId: string | null) => ['town', 'mine', chosenId ?? 'nearby'] as const;

export async function fetchMyTown(
  http: HttpClient,
  chosenId: string | null,
  here: () => Promise<{ latitude: number; longitude: number } | null>,
): Promise<MyTown | null> {
  const towns = await fetchTownListings(http, chosenId);
  const pick = pickMyTown(towns, chosenId, chosenId ? null : await here().catch(() => null));
  if (!pick) return null;
  const response = await http.request({ path: `/municipal/public/${pick.id}/bins`, method: 'GET' });
  if (response.status < 200 || response.status >= 300) return null;
  const data = unwrapDataObject(response.body);
  const bins = Array.isArray(data?.bins)
    ? data.bins.flatMap((b) => {
        const parsed = parseBin(b);
        return parsed ? [parsed] : [];
      })
    : [];
  return { id: pick.id, name: pick.name, logo: pick.logo, bins, notes: str(data?.notes), verified: pick.verified === true };
}

export async function saveAccountBinTips(http: HttpClient, tips: SavedBinTip[]): Promise<boolean> {
  const response = await http.request({ path: '/profile/bin-tips', method: 'PUT', body: { tips } });
  return response.status >= 200 && response.status < 300;
}
