import {
  hasTip,
  instructionSteps,
  parseBinTips,
  pickMyTown,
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
});
