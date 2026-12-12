import { eventCategoryChips, matchesEventCategory } from '../event-categories';

const newHaven = { latitude: 41.3083, longitude: -72.9279 };
const ev = (category: string | undefined, lat = 41.31, lng = -72.93) => ({
  kind: 'campaign',
  category,
  lat,
  lng,
});

describe('event category chips (web eventCategoryChips, Dec 12)', () => {
  it('lists only the kinds near the person, in the list order, with counts', () => {
    const chips = eventCategoryChips(
      [ev('swap'), ev('hazardous'), ev('swap'), ev('donate', 43.16, -77.61)],
      newHaven,
    );
    expect(chips.map((c) => [c.key, c.count])).toEqual([
      ['hazardous', 1],
      ['swap', 2],
    ]);
    expect(chips[1]?.label).toBe('Swaps & giveaways');
  });

  it('falls back to every event when none are near, and to all with no location', () => {
    const far = [ev('donate', 43.16, -77.61), ev('e-waste', 43.2, -77.6)];
    expect(eventCategoryChips(far, newHaven).map((c) => c.key)).toEqual(['e-waste', 'donate']);
    expect(eventCategoryChips(far, null)).toHaveLength(2);
  });

  it('counts an event without a category as Other, and keeps unknown keys last', () => {
    const chips = eventCategoryChips([ev(undefined), ev('brand-new')], null);
    expect(chips.map((c) => c.label)).toEqual(['Other', 'brand-new']);
  });

  it('ignores places that are not events', () => {
    expect(eventCategoryChips([{ kind: 'simple', lat: 41.31, lng: -72.93 }], null)).toEqual([]);
  });

  it('matches every event with no chip on', () => {
    expect(matchesEventCategory({ category: 'swap' }, null)).toBe(true);
    expect(matchesEventCategory({ category: 'swap' }, 'swap')).toBe(true);
    expect(matchesEventCategory({ category: 'swap' }, 'donate')).toBe(false);
    expect(matchesEventCategory({}, 'other')).toBe(true);
  });
});
