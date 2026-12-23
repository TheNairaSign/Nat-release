export type CurbsideItem = {
  id: string;
  title: string;
  description: string;
  material: string | null;
  photos: string[];
  latitude: number;
  longitude: number;
  address: string;
  postedAt: string;
  lastSeenAt: string;
  faded: boolean;
  expiresAt: string;
  postedBy: string;
  mine: boolean;
};

type Seen = { label: string; label_confidence?: number; material: string | null };

const str = (value: unknown) => (typeof value === 'string' ? value : '');

export function parseCurbsideItem(raw: unknown): CurbsideItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const id = str(row.id) || str(row._id);
  const latitude = Number(row.latitude);
  const longitude = Number(row.longitude);
  if (!id || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  const photos = Array.isArray(row.photos) ? row.photos.filter((p): p is string => typeof p === 'string') : [];
  const postedAt = str(row.postedAt);
  return {
    id,
    title: str(row.title),
    description: str(row.description),
    material: typeof row.material === 'string' && row.material ? row.material : null,
    photos,
    latitude,
    longitude,
    address: str(row.address),
    postedAt,
    lastSeenAt: str(row.lastSeenAt) || postedAt,
    faded: row.faded === true,
    expiresAt: str(row.expiresAt),
    postedBy: str(row.postedBy) || 'Someone',
    mine: row.mine === true,
  };
}

export function parseCurbsideItems(raw: unknown): CurbsideItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((row) => {
    const item = parseCurbsideItem(row);
    return item ? [item] : [];
  });
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function describeCurbside(items: Seen[]): {
  title: string;
  description: string;
  material: string | null;
} {
  const sorted = [...items].sort((a, b) => (b.label_confidence ?? 0) - (a.label_confidence ?? 0));
  const names = Array.from(new Set(sorted.map((i) => i.label.trim().toLowerCase()).filter(Boolean)));
  const main = sorted[0];
  if (names.length === 0 || !main) return { title: '', description: '', material: null };
  const material = main.material && main.material !== 'mixed' ? main.material : null;
  const title = cap(names.length > 1 ? `${names[0]} and ${names.length - 1} more` : names[0]!);
  const listed =
    names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  const description = `Free on the curb: ${listed}${material ? ` (${material})` : ''}. Take it if you can use it, and mark it gone when it's picked up.`;
  return { title: title.slice(0, 80), description: description.slice(0, 500), material };
}

export function curbsideAgo(iso: string, now = Date.now()): string {
  const mins = Math.max(1, Math.round((now - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

export function curbsideMeta(item: CurbsideItem, now = Date.now()): string {
  const who = item.mine ? 'You posted' : `${item.postedBy} posted`;
  const seen =
    new Date(item.lastSeenAt).getTime() - new Date(item.postedAt).getTime() > 60_000
      ? ` · still there ${curbsideAgo(item.lastSeenAt, now)}`
      : '';
  return `${who} ${curbsideAgo(item.postedAt, now)}${seen}${item.faded ? ' · may be gone' : ''}`;
}

export function curbsideDirectionsUrl(item: Pick<CurbsideItem, 'latitude' | 'longitude'>): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${item.latitude},${item.longitude}`;
}
