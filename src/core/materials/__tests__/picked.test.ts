import { isPickedMaterial, pickedMaterialFirst } from '@/core/materials';

describe('picked material in a place card', () => {
  it('matches the picked chip by name, case and alias', () => {
    expect(isPickedMaterial('plastic', 'Plastic')).toBe(true);
    expect(isPickedMaterial('glass', 'Plastic')).toBe(false);
    expect(isPickedMaterial('glass', null)).toBe(false);
  });

  it('puts the picked material first and keeps the rest in order', () => {
    expect(pickedMaterialFirst(['plastic', 'SodaLime', 'glass'], 'Glass')).toEqual(['glass', 'plastic', 'SodaLime']);
    expect(pickedMaterialFirst(['plastic', 'glass'], null)).toEqual(['plastic', 'glass']);
    expect(pickedMaterialFirst(['glass'], 'Glass')).toEqual(['glass']);
  });
});
