import {
  inviteMessage,
  normalizeFriendCode,
  parseOverview,
  parseShare,
  shareDetail,
  shareSections,
  shareTitle,
} from '../friends';

const owner = { id: 'ada', name: 'Ada Obi', photo: null };

describe('friends', () => {
  it('reads the overview, skipping rows without a person', () => {
    const overview = parseOverview({
      code: 'K7P2QX',
      friends: [owner, { name: 'no id' }],
      incoming: [{ id: 'r1', person: owner }],
      outgoing: [{ id: 'r2' }],
    });
    expect(overview.code).toBe('K7P2QX');
    expect(overview.friends).toHaveLength(1);
    expect(overview.incoming[0]?.person.name).toBe('Ada Obi');
    expect(overview.outgoing).toHaveLength(0);
  });

  it('reads a share, with how many and how long it has', () => {
    const share = parseShare({ id: 's1', kind: 'food', name: 'limes', quantity: 3, expiresOn: '2026-12-08', owner });
    expect(share).not.toBeNull();
    expect(shareTitle(share!)).toBe('3 × limes');
    expect(shareDetail(share!, new Date(2026, 11, 7, 12))).toMatch(/tomorrow/i);
  });

  it('says what condition a thing is in', () => {
    const lamp = parseShare({ id: 's2', kind: 'thing', name: 'lamp', condition: 'repair', owner })!;
    expect(shareDetail(lamp)).toBe('needs a repair');
  });

  it('keeps food and things apart', () => {
    const food = parseShare({ id: 'a', kind: 'food', name: 'eggs', owner })!;
    const thing = parseShare({ id: 'b', kind: 'thing', name: 'chair', owner })!;
    expect(shareSections([thing, food])).toEqual({ food: [food], things: [thing] });
  });

  it('reads friend codes as typed, and puts the code in the invite', () => {
    expect(normalizeFriendCode(' k7p-2qx ')).toBe('K7P2QX');
    expect(inviteMessage('K7P2QX')).toContain('K7P2QX');
  });
});
