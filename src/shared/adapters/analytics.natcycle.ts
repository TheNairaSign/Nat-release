import { AppState, Platform } from 'react-native';

import {
  appForPath,
  cleanProps,
  FLUSH_MS,
  MAX_BATCH,
  nextVisit,
  type TrackedApp,
} from '@/core/analytics';
import type { Analytics, AnalyticsProps } from '@/shared/ports/analytics';
import type { HttpClient } from '@/shared/ports/http';
import type { KeyValueStore } from '@/shared/ports/key-value-store';

const VISIT_KEY = 'natcycle:visit';

type Queued = {
  name: string;
  app: TrackedApp;
  path: string;
  props: Record<string, string | number | boolean>;
  at: string;
};

/**
 * Sends the app's events to NatCycle's own analytics (POST /api/analytics/events), as
 * web does: the device's guest id is the visitor, a visit ends after 30 idle minutes,
 * the member's token (added by the http client) marks them signed in. Batched every few
 * seconds and when the app goes to the background; failures are ignored, so tracking
 * never gets in anyone's way.
 */
export function createNatcycleAnalytics({
  http,
  getGuestId,
  kv,
  now = () => Date.now(),
}: {
  http: HttpClient;
  getGuestId: () => Promise<string>;
  /** Keeps the visit across relaunches, so reopening within 30 minutes is the same visit. */
  kv?: KeyValueStore;
  now?: () => number;
}): Analytics {
  let queue: Queued[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;
  let visit: { id: string; seen: number } | null = null;
  let path = '/';
  let lastScreen = { path: '', at: 0 };

  async function flush() {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    await ready;
    while (queue.length > 0) {
      const events = queue.slice(0, MAX_BATCH);
      queue = queue.slice(MAX_BATCH);
      visit = nextVisit(visit, Date.parse(events[0]!.at));
      visit = { ...visit, seen: Date.parse(events[events.length - 1]!.at) };
      void kv?.set(VISIT_KEY, visit).catch(() => undefined);
      try {
        const visitorId = await getGuestId();
        await http.request({
          path: '/analytics/events',
          method: 'POST',
          body: { visitorId, sessionId: visit?.id ?? null, platform: 'app', os: Platform.OS, events },
        });
      } catch {
        /* never in the way */
      }
    }
  }

  // The visit kept from the last launch; batches wait for it, so the first screen after
  // a relaunch joins that visit when it's under 30 minutes old.
  const ready: Promise<void> = kv
    ? kv
        .get<{ id: string; seen: number }>(VISIT_KEY)
        .then((kept) => {
          if (kept?.id) visit = kept;
        })
        .catch(() => undefined)
    : Promise.resolve();

  AppState.addEventListener('change', (state) => {
    if (state !== 'active') void flush();
  });

  function track(event: string, props?: AnalyticsProps) {
    try {
      queue.push({ name: event, app: appForPath(path), path, props: cleanProps(props), at: new Date(now()).toISOString() });
      if (!timer) timer = setTimeout(() => void flush(), FLUSH_MS);
    } catch {
      /* never in the way */
    }
  }

  return {
    track,
    screen(next) {
      path = next || '/';
      // The same screen twice within a second (a redirect, a re-render) is one view.
      const at = now();
      if (path === lastScreen.path && at - lastScreen.at < 1000) return;
      lastScreen = { path, at };
      track('page_view');
    },
    identify() {
      /* the http client sends the member's token with every request */
    },
  };
}
