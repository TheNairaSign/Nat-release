import { markersToDraw, type MapMarker } from '@/shared/ui/maps/WhereMap';

const marker = (id: string, lat: number, lng: number, selected = false): MapMarker => ({
  id,
  lat,
  lng,
  selected,
});

// A view around Berlin, CT at street level.
const region = {
  ne: [-72.7, 41.67] as [number, number],
  sw: [-72.8, 41.57] as [number, number],
  center: [-72.75, 41.62] as [number, number],
  zoom: 13,
};

describe('markersToDraw', () => {
  it('draws pins for the markers in view, nearest the middle first, up to the cap', () => {
    const markers = [
      marker('near', 41.621, -72.751),
      marker('edge', 41.66, -72.71),
      marker('outside', 41.9, -72.4),
    ];
    expect([...markersToDraw(markers, region, { viewMinZoom: 7.5, maxViews: 5 })].sort()).toEqual([
      'edge',
      'near',
    ]);
    expect([...markersToDraw(markers, region, { viewMinZoom: 7.5, maxViews: 1 })]).toEqual(['near']);
  });

  it('always draws the open pin, and only that when zoomed far out', () => {
    const markers = [marker('open', 41.9, -72.4, true), marker('near', 41.621, -72.751)];
    expect([...markersToDraw(markers, region, { viewMinZoom: 7.5, maxViews: 5 })].sort()).toEqual([
      'near',
      'open',
    ]);
    expect([...markersToDraw(markers, { ...region, zoom: 6 }, { viewMinZoom: 7.5, maxViews: 5 })]).toEqual([
      'open',
    ]);
  });
});
