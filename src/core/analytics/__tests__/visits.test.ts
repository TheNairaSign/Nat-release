import { appForPath, cleanProps, nextVisit, VISIT_IDLE_MS } from '../visits';

describe('appForPath', () => {
  it('names the part of NatCycle for each screen, guest screens too', () => {
    expect(appForPath('/home')).toBe('home');
    expect(appForPath('/guest/dashboard')).toBe('home');
    expect(appForPath('/guest/where')).toBe('where');
    expect(appForPath('/ai/grocery')).toBe('grocery');
    expect(appForPath('/grocery/history')).toBe('grocery');
    expect(appForPath('/guest/ai')).toBe('diva');
    expect(appForPath('/snapdivert/history')).toBe('snapdivert');
    expect(appForPath('/campaigns/123')).toBe('events');
    expect(appForPath('/friends')).toBe('friends');
    expect(appForPath('/friends/chat/abc')).toBe('friends');
    expect(appForPath('/town-bins')).toBe('town');
    expect(appForPath('/guest/town-bins')).toBe('town');
    expect(appForPath('/notifications')).toBe('profile');
    expect(appForPath('/sign-in')).toBe('auth');
    expect(appForPath('/somewhere-else')).toBe('other');
  });
});

describe('nextVisit', () => {
  it('keeps the visit while active and starts a new one after 30 idle minutes', () => {
    const first = nextVisit(null, 1000, () => 0.5);
    expect(first.id).toMatch(/^s_[a-z0-9]{8,}$/);
    expect(nextVisit(first, 1000 + 60_000).id).toBe(first.id);
    expect(nextVisit(first, 1000 + VISIT_IDLE_MS + 1, () => 0.25).id).not.toBe(first.id);
  });
});

describe('cleanProps', () => {
  it('drops empty details', () => {
    expect(cleanProps({ query: 'paint', results: 0, name: '', kind: null })).toEqual({ query: 'paint', results: 0 });
  });
});
