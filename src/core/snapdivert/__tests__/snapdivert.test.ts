import { buildSnapDivertAllChat, buildSnapDivertChat, guestItems, nearestInCrop, parseIdentified, tapCrop, whereFor } from '../snapdivert';

describe('SnapDivert', () => {
  it('asks DiVA about one item with its condition', () => {
    const chat = buildSnapDivertChat({ name: 'Cabinet', material: 'wood', condition: 'repair' }, { city: 'New Haven' });
    expect(chat.question).toBe("How do I divert my cabinet? It's needs repair.");
    expect(chat.context).toEqual({
      divert: { item: 'Cabinet', material: 'wood', condition: 'repair', state: 'active', place: { city: 'New Haven' } },
    });
  });

  it('asks about everything on the photo in one question', () => {
    const chat = buildSnapDivertAllChat([
      { tag: 1, name: 'Chair', material: 'wood', condition: 'good' },
      { tag: 2, name: 'Lamp', material: 'metal', condition: null },
    ]);
    expect(chat.question).toBe('How do I divert these: 1. Chair (good, usable); 2. Lamp?');
    expect(chat.context.divert).toMatchObject({ item: 'chair and lamp', material: null });
  });

  it('opens the Where tab for the material, or the whole map', () => {
    expect(whereFor('cardboard')).toBe('/where?materialType=paper');
    expect(whereFor('fabric')).toBe('/where?materialType=fabrics');
    expect(whereFor('wood')).toBe('/where');
  });

  it("keeps a guest's items on screen in the shape of kept ones", () => {
    const found = parseIdentified({ items: [{ tag: 1, label: 'kettle', material: 'metal', box: { x_min: 0, y_min: 0, x_max: 1, y_max: 1 } }] });
    const items = guestItems('https://img/x.jpg', found);
    expect(items[0]).toMatchObject({ _id: 'guest-1', name: 'kettle', status: 'pending', condition: null });
  });
});

describe('tap to add', () => {
  const url = 'https://res.cloudinary.com/x/image/upload/v1/snap.jpg';
  it('crops the photo around the tap, kept inside the photo', () => {
    const crop = tapCrop(url, { x: 0.95, y: 0.1 });
    expect(crop).toEqual({
      url: 'https://res.cloudinary.com/x/image/upload/c_crop,w_0.4,h_0.4,x_0.6000,y_0.0000/v1/snap.jpg',
      left: 0.6,
      top: 0,
      size: 0.4,
    });
    expect(tapCrop('https://example.com/a.jpg', { x: 0.5, y: 0.5 })).toBeNull();
  });
  it('places the item nearest the crop centre back on the whole photo', () => {
    const crop = { url, left: 0.2, top: 0.4, size: 0.4 };
    const found = [
      { tag: 1, label: 'edge', label_confidence: 0.9, material: null, box: { x_min: 0, y_min: 0, x_max: 0.2, y_max: 0.2 } },
      { tag: 2, label: 'mid', label_confidence: 0.9, material: 'glass', box: { x_min: 0.4, y_min: 0.4, x_max: 0.6, y_max: 0.6 } },
    ];
    const item = nearestInCrop(found, crop);
    expect(item?.label).toBe('mid');
    expect(item?.box.x_min).toBeCloseTo(0.36);
    expect(item?.box.y_max).toBeCloseTo(0.64);
    expect(nearestInCrop([], crop)).toBeNull();
  });
});
