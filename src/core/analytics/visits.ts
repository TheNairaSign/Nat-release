/**
 * NatCycle's own analytics (Dec 10 meeting), the same events web sends: pages opened
 * and what people do there, guests included, posted to /api/analytics/events and shown
 * in Admin → Data → NatCycle. See web `utils/visitTracker.ts`.
 */

export type TrackedApp =
  | 'home'
  | 'where'
  | 'diva'
  | 'grocery'
  | 'snapdivert'
  | 'impact'
  | 'profile'
  | 'events'
  | 'friends'
  | 'town'
  | 'auth'
  | 'other';

export type TrackedEvent =
  | 'page_view'
  | 'where_search'
  | 'where_place_open'
  | 'where_directions'
  | 'where_material'
  | 'where_tab'
  | 'where_event_category'
  | 'diva_question'
  | 'grocery_scan'
  | 'snap_scan'
  | 'town_ask'
  | 'town_snap'
  | 'town_bin_open'
  | 'town_tip_saved'
  | 'town_scan'
  | 'curbside_post'
  | 'curbside_gone'
  | 'friends_chat'
  | 'home_tile';

/** A visit ends after 30 minutes without activity, as on web. */
export const VISIT_IDLE_MS = 30 * 60 * 1000;
/** Events wait this long, then go in one request. */
export const FLUSH_MS = 4000;
/** The most events one request carries (the server's limit). */
export const MAX_BATCH = 25;

/** Which part of NatCycle a screen belongs to (expo-router path, guest screens too). */
export function appForPath(pathname: string): TrackedApp {
  const path = (pathname || '/').toLowerCase().replace(/^\/guest(?=\/|$)/, '') || '/';
  if (path === '/' || path.startsWith('/home') || path.startsWith('/dashboard') || path.startsWith('/waste-apps')) {
    return 'home';
  }
  if (path.startsWith('/friends')) return 'friends';
  if (path.startsWith('/town-bins')) return 'town';
  if (path.startsWith('/where') || path.startsWith('/saved-places') || path.startsWith('/dropoff') || path.startsWith('/log-dropoff')) {
    return 'where';
  }
  if (path.startsWith('/ai/grocery') || path.startsWith('/grocery')) return 'grocery';
  if (path.startsWith('/ai')) return 'diva';
  if (path.startsWith('/snapdivert')) return 'snapdivert';
  if (path.startsWith('/impact') || path.startsWith('/material-contributions')) return 'impact';
  if (path.startsWith('/campaigns')) return 'events';
  if (/^\/(profile|tokens|notifications)(\/|$)/.test(path)) return 'profile';
  if (/^\/(sign-in|sign-up|forgot-password|reset-password|verify-email)(\/|$)/.test(path)) return 'auth';
  return 'other';
}

/** The visit id: kept while the person is active, a new one after 30 idle minutes. */
export function nextVisit(
  current: { id: string; seen: number } | null,
  now: number,
  random: () => number = Math.random,
): { id: string; seen: number } {
  if (current && now - current.seen < VISIT_IDLE_MS) return { id: current.id, seen: now };
  // Always long enough for the server (8+ characters), whatever the random draw.
  const tail = Math.floor(random() * 36 ** 8).toString(36).padStart(8, '0');
  return { id: `s_${now.toString(36)}${tail}`, seen: now };
}

/** Drops empty details; the server keeps only the ones each event may carry. */
export function cleanProps(
  props: Record<string, string | number | boolean | null | undefined> | undefined,
): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value !== null && value !== undefined && value !== '') out[key] = value;
  }
  return out;
}
