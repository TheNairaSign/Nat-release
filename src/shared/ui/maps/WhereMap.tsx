import type { ReactNode } from 'react';
import Mapbox from '@rnmapbox/maps';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { getEnv } from '@/shared/config/env';

/** Room around each marker for its glow and badge; see the MarkerView note. */
const MARKER_BLEED = 24;

/** A box to fit the camera to, with room kept clear at each edge (web fitBounds). */
export type MapFrame = {
  ne: [number, number];
  sw: [number, number];
  padding: { top: number; bottom: number; left: number; right: number };
};

export type MapMarker = {
  id: string;
  lat: number;
  lng: number;
  selected: boolean;
};

/**
 * For maps with many points (Where loads up to 2000): every point is a small dot the map
 * draws itself, and only the points in view get a full pin, as a view over the map.
 *
 * Pins used to be pictures the map drew (symbol images made from views). rnmapbox takes
 * that picture as soon as the pin view is sized, before what's inside it is laid out, and
 * never attaches the view, so remote icons never load: on phones most pins came out
 * blank. Views always draw; keeping them to what's in view keeps the map quick.
 */
export type MarkerCulling = {
  /** Below this zoom only the open pin is a view; the rest stay dots. */
  viewMinZoom: number;
  /** The most pins drawn as views at once, nearest the middle of the map first. */
  maxViews: number;
};

type Region = {
  ne: [number, number];
  sw: [number, number];
  center: [number, number];
  zoom: number;
};

function inRegion(marker: MapMarker, region: Region): boolean {
  const [east, north] = region.ne;
  const [west, south] = region.sw;
  if (marker.lat < south || marker.lat > north) return false;
  // A box across the antimeridian has west > east.
  return west <= east
    ? marker.lng >= west && marker.lng <= east
    : marker.lng >= west || marker.lng <= east;
}

/** Which markers get a full pin: the open ones always, then those in view, nearest first. */
export function markersToDraw(
  markers: MapMarker[],
  region: Region,
  culling: MarkerCulling,
): Set<string> {
  const ids = new Set(markers.filter((m) => m.selected).map((m) => m.id));
  if (region.zoom < culling.viewMinZoom) return ids;
  const [lng, lat] = region.center;
  const near = markers
    .filter((m) => !m.selected && inRegion(m, region))
    .map((m) => ({ id: m.id, d: (m.lat - lat) ** 2 + (m.lng - lng) ** 2 }))
    .sort((a, b) => a.d - b.d)
    .slice(0, culling.maxViews);
  for (const m of near) ids.add(m.id);
  return ids;
}

/** Before the map reports where it is, when it's fitting a box: that box. */
function regionOfFrame(frame: MapFrame): Region {
  const [east, north] = frame.ne;
  const [west, south] = frame.sw;
  const span = Math.max(east - west, north - south, 1e-6);
  return {
    ne: frame.ne,
    sw: frame.sw,
    center: [(east + west) / 2, (north + south) / 2],
    // The zoom at which that span about fills a phone's width.
    zoom: Math.log2(360 / span),
  };
}

/** Before the map reports where it is: a box around the camera's centre. */
function regionAround(center: { latitude: number; longitude: number }, zoom: number): Region {
  // Half a phone screen is about 180 / 2^zoom degrees of longitude wide.
  const half = 180 / 2 ** zoom;
  return {
    ne: [center.longitude + half, center.latitude + half],
    sw: [center.longitude - half, center.latitude - half],
    center: [center.longitude, center.latitude],
    zoom,
  };
}

export function WhereMap({
  center,
  zoom,
  markers,
  showsUser,
  children,
  onMarkerPress,
  cameraMode = 'follow',
  frame,
  onZoomChange,
  flyTo,
  culling,
}: {
  center: { latitude: number; longitude: number };
  zoom: number;
  markers: MapMarker[];
  showsUser: boolean;
  children: (marker: MapMarker) => ReactNode;
  onMarkerPress: (id: string) => void;
  /**
   * `follow` (default) keeps the camera bound to `center`/`zoom` — Where needs
   * this so selecting a place recentres the map.
   *
   * `initial` positions the camera once and then leaves it alone. A controlled
   * Camera re-applies its `zoomLevel` on every render, which silently undoes
   * the user's pinch — that is why the Impact map would not zoom.
   */
  cameraMode?: 'follow' | 'initial';
  /** When set, the camera fits this box instead of `center`/`zoom`. */
  frame?: MapFrame | null;
  /** The zoom as the person pinches, for markers that change with it. */
  onZoomChange?: (zoom: number) => void;
  /**
   * A one-off move, e.g. the locate button. A new `key` flies there even when the
   * target equals the current `center` — the person may have panned away since, and a
   * controlled camera with unchanged props would stay where they left it.
   */
  flyTo?: { key: number; latitude: number; longitude: number; zoom: number } | null;
  /** Many points: dots for all, full pins for those in view (see MarkerCulling). */
  culling?: MarkerCulling | null;
}) {
  const cameraRef = useRef<Mapbox.Camera>(null);
  // Where the map is, as of the last time it came to rest.
  const [region, setRegion] = useState<Region | null>(null);

  useEffect(() => {
    Mapbox.setAccessToken(getEnv().mapboxToken);
  }, []);

  useEffect(() => {
    if (!flyTo) return;
    cameraRef.current?.setCamera({
      centerCoordinate: [flyTo.longitude, flyTo.latitude],
      zoomLevel: flyTo.zoom,
      animationDuration: 800,
    });
    // Only a new key means a new move.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyTo?.key]);

  // The camera moves whenever these change identity, so they're kept stable: a re-render
  // (a reported zoom, a loaded list) mustn't undo the person's own pinch or pan.
  const centerCoordinate = useMemo(
    () => [center.longitude, center.latitude],
    [center.longitude, center.latitude],
  );
  const frameKey = frame
    ? `${frame.ne.join()}|${frame.sw.join()}|${Object.values(frame.padding).join()}`
    : '';
  const bounds = useMemo(
    () =>
      frame
        ? {
            ne: frame.ne,
            sw: frame.sw,
            paddingTop: frame.padding.top,
            paddingBottom: frame.padding.bottom,
            paddingLeft: frame.padding.left,
            paddingRight: frame.padding.right,
          }
        : undefined,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [frameKey],
  );

  // Until the map first comes to rest, a box round the camera stands in for its view.
  const startRegion = useMemo(
    () =>
      frame
        ? regionOfFrame(frame)
        : regionAround({ latitude: center.latitude, longitude: center.longitude }, zoom),
    // The frame is keyed by its contents (frameKey), as the camera's bounds are.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [frameKey, center.latitude, center.longitude, zoom],
  );
  const drawn = useMemo(
    () => (culling ? markersToDraw(markers, region ?? startRegion, culling) : null),
    [markers, region, startRegion, culling],
  );
  const viewMarkers = drawn ? markers.filter((m) => drawn.has(m.id)) : markers;

  // Every point the map draws as a dot, except those with a pin drawn over them.
  const dotShape = useMemo(
    () =>
      drawn
        ? {
            type: 'FeatureCollection' as const,
            features: markers
              .filter((marker) => !drawn.has(marker.id))
              .map((marker) => ({
                type: 'Feature' as const,
                id: marker.id,
                properties: { id: marker.id },
                geometry: { type: 'Point' as const, coordinates: [marker.lng, marker.lat] },
              })),
          }
        : null,
    [markers, drawn],
  );

  return (
    <Mapbox.MapView
      testID="where-map"
      style={StyleSheet.absoluteFill}
      styleURL="mapbox://styles/mapbox/streets-v12"
      scaleBarEnabled={false}
      logoEnabled={false}
      attributionEnabled={false}
      onCameraChanged={
        onZoomChange ? (state) => onZoomChange(state.properties.zoom) : undefined
      }
      onMapIdle={
        culling
          ? (state) => {
              const { bounds, center: c, zoom: z } = state.properties;
              setRegion({
                ne: bounds.ne as [number, number],
                sw: bounds.sw as [number, number],
                center: c as [number, number],
                zoom: z,
              });
            }
          : undefined
      }
    >
      {cameraMode === 'follow' && frame && bounds ? (
        <Mapbox.Camera
          ref={cameraRef}
          bounds={bounds}
          animationDuration={900}
        />
      ) : cameraMode === 'follow' ? (
        <Mapbox.Camera
          ref={cameraRef}
          centerCoordinate={centerCoordinate}
          zoomLevel={zoom}
          animationDuration={700}
        />
      ) : (
        <Mapbox.Camera
          ref={cameraRef}
          defaultSettings={{
            centerCoordinate: [center.longitude, center.latitude],
            zoomLevel: zoom,
          }}
        />
      )}
      {showsUser ? <Mapbox.UserLocation visible animated /> : null}
      {dotShape ? (
        <Mapbox.ShapeSource
          id="where-dots"
          shape={dotShape}
          // A finger is bigger than a dot: taps land within 44pt of one.
          hitbox={{ width: 44, height: 44 }}
          onPress={(event) => {
            const id = event.features[0]?.properties?.id;
            if (typeof id === 'string') onMarkerPress(id);
          }}
        >
          <Mapbox.CircleLayer
            id="where-dots-layer"
            style={{
              circleRadius: 5,
              circleColor: '#1F5D20',
              circleStrokeWidth: 1,
              circleStrokeColor: '#ffffff',
            }}
          />
        </Mapbox.ShapeSource>
      ) : null}
      {viewMarkers.map((marker) => (
        // MarkerView, not PointAnnotation: on Android PointAnnotation
        // rasterises its children into a bitmap, which drops the drop-shadow,
        // squares off `borderRadius` (circles became boxes) and mangles the
        // absolutely-positioned secondary-material badge. MarkerView mounts
        // real RN views over the map, so all three survive.
        <Mapbox.MarkerView
          key={marker.id}
          coordinate={[marker.lng, marker.lat]}
          allowOverlap
          anchor={{ x: 0.5, y: 0.5 }}
        >
          {/* Bleed room: MarkerView's native container on Android is sized
              to its child and clips anything outside it. The pin's drop-glow
              extends ~19px past the body and the secondary-material badge
              sits at -25% bottom-right, so without this padding both were
              cut off. Symmetric, so the anchor still centres the pin, and
              `box-none` so the padding itself never steals a tap from a
              neighbouring pin. */}
          <View pointerEvents="box-none" style={{ padding: MARKER_BLEED }}>
            <Pressable
              testID={`where-place-${marker.id}`}
              accessibilityRole="button"
              onPress={() => onMarkerPress(marker.id)}
            >
              {children(marker)}
            </Pressable>
          </View>
        </Mapbox.MarkerView>
      ))}
    </Mapbox.MapView>
  );
}
