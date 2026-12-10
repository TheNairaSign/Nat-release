import { createNatcycleAnalytics } from '../analytics.natcycle';
import type { HttpRequest } from '@/shared/ports/http';

function setup(fail = false) {
  const sent: HttpRequest[] = [];
  const http = {
    request: jest.fn(async (input: HttpRequest) => {
      sent.push(input);
      if (fail) throw new Error('offline');
      return { status: 204, body: null };
    }),
  };
  let clock = Date.parse('2026-12-10T15:00:00Z');
  const analytics = createNatcycleAnalytics({
    http,
    getGuestId: async () => '6f1c2a3b-1111-4222-8333-944455556666',
    now: () => clock,
  });
  return { analytics, sent, advance: (ms: number) => (clock += ms) };
}

describe('createNatcycleAnalytics', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('sends screens and actions in one batch, as the phone app, with the guest id', async () => {
    const { analytics, sent } = setup();
    analytics.screen('/guest/where');
    analytics.track('where_search', { query: 'paint', results: 0, name: '' });
    expect(sent).toHaveLength(0);
    await jest.advanceTimersByTimeAsync(4000);
    expect(sent).toHaveLength(1);
    const body = sent[0]!.body as {
      visitorId: string;
      sessionId: string;
      platform: string;
      events: { name: string; app: string; path: string; props: Record<string, unknown> }[];
    };
    expect(sent[0]!.path).toBe('/analytics/events');
    expect(body.platform).toBe('app');
    expect(body.visitorId).toBe('6f1c2a3b-1111-4222-8333-944455556666');
    expect(body.sessionId).toMatch(/^s_/);
    expect(body.events.map((e) => [e.name, e.app, e.path])).toEqual([
      ['page_view', 'where', '/guest/where'],
      ['where_search', 'where', '/guest/where'],
    ]);
    expect(body.events[1]!.props).toEqual({ query: 'paint', results: 0 });
  });

  it('counts the same screen twice within a second once', async () => {
    const { analytics, sent, advance } = setup();
    analytics.screen('/home');
    analytics.screen('/home');
    advance(2000);
    analytics.screen('/home');
    await jest.advanceTimersByTimeAsync(4000);
    const events = (sent[0]!.body as { events: unknown[] }).events;
    expect(events).toHaveLength(2);
  });

  it('never throws when sending fails', async () => {
    const { analytics } = setup(true);
    analytics.track('diva_question', { section: 'general' });
    await expect(jest.advanceTimersByTimeAsync(4000)).resolves.toBeUndefined();
  });

  it('carries the visit over a relaunch within 30 minutes', async () => {
    const store = new Map<string, unknown>();
    const kv = {
      get: async <T,>(k: string) => (store.get(k) as T) ?? null,
      set: async (k: string, v: unknown) => void store.set(k, v),
      remove: async (k: string) => void store.delete(k),
    };
    const sent: HttpRequest[] = [];
    const http = { request: async (input: HttpRequest) => (sent.push(input), { status: 204, body: null }) };
    const clock = Date.parse('2026-12-10T15:00:00Z');
    const first = createNatcycleAnalytics({ http, getGuestId: async () => 'g'.repeat(20), kv, now: () => clock });
    first.screen('/home');
    await jest.advanceTimersByTimeAsync(4000);
    const second = createNatcycleAnalytics({ http, getGuestId: async () => 'g'.repeat(20), kv, now: () => clock + 60_000 });
    // Counted at once on launch, before the kept visit has loaded.
    second.screen('/where');
    await jest.advanceTimersByTimeAsync(4000);
    const ids = sent.map((r) => (r.body as { sessionId: string }).sessionId);
    expect(ids).toHaveLength(2);
    expect(ids[1]).toBe(ids[0]);
  });
});
