import {
  ADDED_TOWN_PANEL_ORDER,
  WHERE_PANEL_ORDER,
  applyCardOrder,
  cardOrderToSave,
  curbsideMeta,
  describeCurbside,
  filterPlaces,
  moveCard,
  parseCardOrder,
  parseCurbsideItems,
  type CurbsideItem,
  type WherePlace,
} from '@/core/where';

describe('card order', () => {
  it('keeps the saved order and slots new cards in after their neighbour', () => {
    expect(applyCardOrder(ADDED_TOWN_PANEL_ORDER, ['curbside', 'points'])).toEqual([
      'curbside',
      'points',
      'events',
      'municipal',
    ]);
    expect(applyCardOrder(WHERE_PANEL_ORDER, ['municipal', 'curbside', 'events'])).toEqual(['points', 'curbside', 'events']);
    expect(applyCardOrder(['points', 'events'], [])).toEqual(['points', 'events']);
  });

  it('moves a card and saves nothing when it is back to the default', () => {
    expect(moveCard(['points', 'events', 'curbside'], 2, 0)).toEqual(['curbside', 'points', 'events']);
    expect(cardOrderToSave(['points', 'events', 'curbside'], WHERE_PANEL_ORDER)).toEqual([]);
    expect(cardOrderToSave(['events', 'points', 'curbside'], WHERE_PANEL_ORDER)).toEqual([
      'events',
      'points',
      'curbside',
    ]);
    expect(parseCardOrder(['events', 'nope', 3])).toEqual(['events']);
    expect(parseCardOrder(null)).toEqual([]);
  });
});

describe('curbside', () => {
  it('writes the post from what the photo shows, as web', () => {
    expect(
      describeCurbside([
        { label: 'Lamp', label_confidence: 0.4, material: 'metal' },
        { label: 'Wooden chair', label_confidence: 0.9, material: 'wood' },
      ]),
    ).toEqual({
      title: 'Wooden chair and 1 more',
      description:
        "Free on the curb: wooden chair and lamp (wood). Take it if you can use it, and mark it gone when it's picked up.",
      material: 'wood',
    });
    expect(describeCurbside([{ label: 'Box', material: 'mixed' }]).material).toBeNull();
    expect(describeCurbside([])).toEqual({ title: '', description: '', material: null });
  });

  it('says who posted, when, and whether it may be gone', () => {
    const now = Date.parse('2026-12-20T12:00:00Z');
    const [item] = parseCurbsideItems([
      {
        id: 'a',
        title: 'Chair',
        photos: ['https://x/1.jpg'],
        latitude: 41.3,
        longitude: -72.9,
        postedAt: '2026-12-17T12:00:00Z',
        lastSeenAt: '2026-12-20T10:00:00Z',
        faded: true,
        postedBy: 'Ada',
      },
      { id: 'bad' },
    ]);
    expect(curbsideMeta(item as CurbsideItem, now)).toBe('Ada posted 3 days ago · still there 2 h ago · may be gone');
    expect(curbsideMeta({ ...(item as CurbsideItem), mine: true, lastSeenAt: item!.postedAt, faded: false }, now)).toBe(
      'You posted 3 days ago',
    );
  });
});

describe('filterPlaces for the new cards', () => {
  const place = (kind: WherePlace['kind'], organizationName?: string): WherePlace => ({
    kind,
    id: `${kind}-${organizationName ?? ''}`,
    name: kind,
    lat: 0,
    lng: 0,
    materials: [],
    record: false,
    organizationName,
  });
  const places = [place('regular'), place('simple'), place('campaign', 'Hamden'), place('campaign', 'Other')];

  it('shows nothing under Curbside and the town’s own events under the town card', () => {
    expect(filterPlaces(places, { organization: null, platform: 'all', focus: 'curbside' })).toEqual([]);
    expect(
      filterPlaces(places, { organization: null, platform: 'all', focus: 'municipal', town: 'hamden' }).map((p) => p.id),
    ).toEqual(['regular-', 'simple-', 'campaign-Hamden']);
  });
});
