import {
  aiHref,
  greetingPeriod,
  happensThisWeek,
  homeGreeting,
  impactMeter,
  whereHref,
} from '@/core/home';

describe('home impact', () => {
  it('maps carbon units onto the Seedling meter', () => {
    const meter = impactMeter(12);
    expect(meter.name).toBe('Seedling');
    expect(meter.start).toBe(0);
    expect(meter.end).toBe(500);
    expect(meter.displayCu).toBe(12);
    expect(meter.filledSegments).toBeGreaterThan(0);
  });

  it('greets by time of day', () => {
    expect(greetingPeriod(9)).toBe('Morning');
    expect(homeGreeting(15, true)).toBe('Good Afternoon there!');
    expect(homeGreeting(15, false, 'Ada')).toBe('Good Afternoon Ada!');
  });

  it('builds Where and AI hrefs', () => {
    expect(whereHref(true, 'Food')).toBe('/guest/where?type=Food');
    expect(whereHref(false, null)).toBe('/where');
    expect(aiHref('How do I recycle?', 's1')).toBe(
      '/ai?q=How+do+I+recycle%3F&suggestionId=s1',
    );
  });
});

describe('events this week', () => {
  const now = new Date('2026-12-23T12:00:00Z').getTime();
  it('counts events on some time in the next 7 days', () => {
    expect(happensThisWeek({ status: 'active', startDate: '2026-12-26T10:00:00Z' }, now)).toBe(true);
    expect(happensThisWeek({ startDate: '2026-12-20T10:00:00Z', endDate: '2026-12-24T10:00:00Z' }, now)).toBe(true);
  });
  it('leaves out past, far, hidden and standing events', () => {
    expect(happensThisWeek({ startDate: '2026-12-20T10:00:00Z' }, now)).toBe(false);
    expect(happensThisWeek({ startDate: '2027-01-05T10:00:00Z' }, now)).toBe(false);
    expect(happensThisWeek({ startDate: '2026-12-24T10:00:00Z', isHidden: true }, now)).toBe(false);
    expect(happensThisWeek({ startDate: '2026-12-24T10:00:00Z', isIndefinite: true }, now)).toBe(false);
    expect(happensThisWeek({ startDate: '2026-12-24T10:00:00Z', status: 'ended' }, now)).toBe(false);
  });
});
