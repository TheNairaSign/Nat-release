import { NEAR_EVENT_KM, haversineKm } from './where';

/**
 * Event categories (Dec 12 2026): the chips on Where's Events card, as on web. The server
 * owns the list (GET /campaigns/categories); this copy is used until it answers, or if it
 * can't.
 */
export type EventCategory = { key: string; label: string };
export type EventCategoryChip = EventCategory & { count: number };

export const FALLBACK_EVENT_CATEGORIES: EventCategory[] = [
  { key: 'holiday-trees', label: 'Holiday trees' },
  { key: 'hazardous', label: 'Hazardous waste' },
  { key: 'shredding', label: 'Shredding' },
  { key: 'e-waste', label: 'E-waste' },
  { key: 'repair', label: 'Repair & tools' },
  { key: 'swap', label: 'Swaps & giveaways' },
  { key: 'clean-up', label: 'Clean-ups' },
  { key: 'clothing', label: 'Clothing' },
  { key: 'donate', label: 'Donate & thrift' },
  { key: 'reuse', label: 'Creative reuse' },
  { key: 'compost', label: 'Compost' },
  { key: 'drop-off', label: 'Recycling drop-off' },
  { key: 'other', label: 'Other' },
];

type EventLike = { kind: string; category?: string; lat: number; lng: number };

/** No chip (null) takes every event; an event with no category counts as Other. */
export function matchesEventCategory(
  place: { category?: string },
  category: string | null,
): boolean {
  return !category || (place.category || 'other') === category;
}

/**
 * The chips for the Events card: the kinds of the events near the person (all of them
 * when none are near, or we don't know where they are), in the list's order, with counts.
 * A kind the list doesn't have yet is shown by its key, last.
 */
export function eventCategoryChips(
  places: EventLike[],
  origin: { latitude: number; longitude: number } | null,
  list: EventCategory[] = FALLBACK_EVENT_CATEGORIES,
): EventCategoryChip[] {
  const events = places.filter((p) => p.kind === 'campaign');
  const near = origin
    ? events.filter(
        (p) =>
          haversineKm(origin.latitude, origin.longitude, p.lat, p.lng) <=
          NEAR_EVENT_KM,
      )
    : events;
  const base = near.length > 0 ? near : events;
  const counts = new Map<string, number>();
  for (const e of base) {
    const key = e.category || 'other';
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const known = list.filter((c) => counts.has(c.key));
  const unknown = [...counts.keys()]
    .filter((key) => !list.some((c) => c.key === key))
    .map((key) => ({ key, label: key }));
  return [...known, ...unknown].map((c) => ({
    ...c,
    count: counts.get(c.key) ?? 0,
  }));
}
