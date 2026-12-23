import {
  hasTip,
  instructionSteps,
  itemInstruction,
  parseBinTips,
  pickMyTown,
  sortIntoBins,
  binTint,
  toggledTips,
  townContext,
  townTitleSize,
  type TownListing,
} from '@/core/town';

const hamden: TownListing = { id: 'h', name: 'Hamden', logo: null, hasBins: true, latitude: 41.3959, longitude: -72.8968 };
const faraway: TownListing = { id: 'f', name: 'Far', logo: null, hasBins: true, latitude: 34.05, longitude: -118.24 };
const noBins: TownListing = { id: 'n', name: 'Near', logo: null, hasBins: false, latitude: 41.39, longitude: -72.89 };

describe('town', () => {
  it('uses the subscribed town even without bins', () => {
    expect(pickMyTown([hamden, noBins], 'n', null)?.id).toBe('n');
  });

  it('picks the nearest town with bins within 25 km', () => {
    const here = { latitude: 41.38, longitude: -72.9 };
    expect(pickMyTown([faraway, noBins, hamden], null, here)?.id).toBe('h');
    expect(pickMyTown([faraway], null, here)).toBeNull();
    expect(pickMyTown([hamden], null, null)).toBeNull();
  });

  it('splits an instruction into steps', () => {
    expect(instructionSteps('Clean the plastic. Remove the label.\nFlatten it')).toEqual([
      'Clean the plastic.',
      'Remove the label.',
      'Flatten it',
    ]);
    expect(instructionSteps(undefined)).toEqual([]);
  });

  it('gives DiVA the bins and the town notes', () => {
    const context = townContext({
      id: 'h',
      name: 'Hamden',
      logo: null,
      notes: 'Pickup on Tuesdays',
      bins: [
        {
          _id: 'b',
          name: 'Blue bin',
          color: '#00f',
          photoUrl: null,
          materials: [
            { material: 'plastic', instruction: ' Rinse it. ' },
            { material: 'bags', accepted: false },
          ],
        },
      ],
    });
    expect(context).toEqual({
      town: {
        id: 'h',
        name: 'Hamden',
        notes: 'Pickup on Tuesdays',
        bins: [
          {
            name: 'Blue bin',
            takes: [{ material: 'plastic', instruction: 'Rinse it.' }],
            not: [{ material: 'bags' }],
          },
        ],
      },
    });
  });

  it('saves and unsaves a tip, case blind', () => {
    const tip = { town: 'Hamden', bin: 'Blue bin', material: 'plastic', instruction: 'Rinse it.' };
    const saved = toggledTips([], tip);
    expect(hasTip(saved, { ...tip, town: 'hamden' })).toBe(true);
    expect(toggledTips(saved, tip)).toEqual([]);
    expect(parseBinTips([tip, { town: 1 }, null])).toEqual([tip]);
  });

  it('steps the title down for long names', () => {
    expect(townTitleSize('hamden').fontSize).toBe(30);
    expect(townTitleSize('west haven').fontSize).toBe(25);
    expect(townTitleSize('north branford').fontSize).toBe(22);
  });

  it('sorts items into the town bins, not accepted last', () => {
    const bins = [
      { _id: 'blue', name: 'Blue', color: '#2563eb', photoUrl: null, materials: [{ material: 'Plastics' }, { material: 'bags', accepted: false }] },
      { _id: 'brown', name: 'Brown', color: '#8B5A2B', photoUrl: null, materials: [{ material: 'organics' }] },
      { _id: 'grey', name: 'Grey', color: '#777777', photoUrl: null, materials: [{ material: 'others' }] },
    ];
    const items = [
      { tag: 1, material: 'plastic', label: 'bottle' },
      { tag: 2, material: 'food', label: 'banana peel' },
      { tag: 3, material: 'plastic', label: 'plastic bags' },
      { tag: 4, material: 'ceramic', label: 'mug' },
    ];
    const groups = sortIntoBins(items, bins).map((g) => [g.bin?._id ?? 'none', g.items.map((i) => i.tag)]);
    expect(groups).toEqual([
      ['blue', [1, 3]],
      ['brown', [2]],
      ['grey', [4]],
    ]);
    const strict = sortIntoBins([{ tag: 5, material: null, label: 'plastic bags' }], bins.slice(0, 2));
    expect(strict.map((g) => g.bin?._id ?? 'none')).toEqual(['blue']);
    expect(sortIntoBins([{ tag: 6, material: 'ceramic', label: 'mug' }], bins.slice(0, 2))[0]?.bin).toBeNull();
  });

  it("gives each item the town's instruction for the rule it matched", () => {
    const bins = [
      {
        _id: 'blue',
        name: 'Blue',
        color: '#2563eb',
        photoUrl: null,
        materials: [{ material: 'Plastics', instruction: ' Rinse it. ' }, { material: 'bags', accepted: false, instruction: 'No bags.' }],
      },
      { _id: 'grey', name: 'Grey', color: '#777777', photoUrl: null, materials: [{ material: 'others', instruction: 'Bag it.' }] },
    ];
    expect(itemInstruction('plastic', 'bottle', bins)).toBe('Rinse it.');
    expect(itemInstruction(null, 'shopping bags', bins)).toBe('');
    expect(itemInstruction('ceramic', 'mug', bins)).toBe('Bag it.');
    expect(itemInstruction('ceramic', 'mug', bins.slice(0, 1))).toBe('');
  });

  it('tints a bin colour', () => {
    expect(binTint('#2563eb', 0.1)).toBe('rgba(37,99,235,0.1)');
    expect(binTint('blue', 0.2)).toBe('rgba(0,0,0,0.2)');
  });
});
