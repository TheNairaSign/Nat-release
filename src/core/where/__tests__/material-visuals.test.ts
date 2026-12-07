import {
  clearMaterialVisuals,
  drawableIconUrl,
  registerMaterialVisuals,
  resolveMaterialVisual,
} from '../material-visuals';

const SVG =
  'https://res.cloudinary.com/dmhgdayk3/image/upload/v1786454647/urs/material-icons/file_yklbir.svg';

describe('drawableIconUrl', () => {
  it('asks Cloudinary for a PNG of an SVG icon', () => {
    expect(drawableIconUrl(SVG)).toBe(
      'https://res.cloudinary.com/dmhgdayk3/image/upload/f_png,w_96,h_96,c_pad,b_transparent/v1786454647/urs/material-icons/file_yklbir.png',
    );
  });

  it('keeps PNG icons as they are', () => {
    const png = 'https://res.cloudinary.com/x/image/upload/v1/icon.png';
    expect(drawableIconUrl(png)).toBe(png);
  });

  it('drops an SVG it cannot convert, so the pin uses its own glyph', () => {
    expect(drawableIconUrl('https://example.com/icon.svg')).toBeNull();
    expect(drawableIconUrl('  ')).toBeNull();
    expect(drawableIconUrl(null)).toBeNull();
  });
});

describe('registerMaterialVisuals', () => {
  afterEach(() => clearMaterialVisuals());

  it('stores the drawable icon with URS colour', () => {
    registerMaterialVisuals([{ category: 'Paper', iconUrl: SVG, colorHex: 'ff8800' }]);
    const visual = resolveMaterialVisual('paper');
    expect(visual?.colorHex).toBe('#FF8800');
    expect(visual?.iconUrl).toContain('/upload/f_png,');
    expect(visual?.iconUrl).toMatch(/\.png$/);
  });
});
