import {
  clearMaterialVisuals,
  forgetIconUrl,
  registerMaterialVisuals,
  registeredIconUrls,
  resolveMaterialVisual,
} from '../material-visuals';

const PNG = 'https://res.cloudinary.com/x/image/upload/books.png';

describe('forgetIconUrl', () => {
  afterEach(() => clearMaterialVisuals());

  it("drops an icon that can't load but keeps the material's colour", () => {
    registerMaterialVisuals([{ category: 'books', iconUrl: PNG, colorHex: '#FF8800' }]);
    forgetIconUrl(PNG);
    expect(resolveMaterialVisual('books')).toEqual({ iconUrl: null, colorHex: '#FF8800' });
    expect(registeredIconUrls()).toEqual([]);
  });

  it('a later chips load does not bring the broken icon back', () => {
    registerMaterialVisuals([{ category: 'books', iconUrl: PNG, colorHex: '#FF8800' }]);
    forgetIconUrl(PNG);
    registerMaterialVisuals([{ category: 'books', iconUrl: PNG, colorHex: '#FF8800' }]);
    expect(resolveMaterialVisual('books')?.iconUrl).toBeNull();
  });
});
