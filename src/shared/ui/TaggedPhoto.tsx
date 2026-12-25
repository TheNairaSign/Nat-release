import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Text } from './Text';

/** Anything with a number on the photo and a box (0..1 of the image) to put it on. */
export type TaggedItem = {
  tag: number;
  box: { x_min: number; y_min: number; x_max: number; y_max: number };
  color?: string;
};

/**
 * A photo shown whole, with each item's numbered dot on it (web TaggedPhoto.tsx): the
 * Grocery Manager's cart and SnapDivert's snaps both use it. A blurred copy fills the
 * frame behind, so an odd-shaped photo leaves no black bands.
 */
export function TaggedPhoto({
  src,
  items,
  activeTag,
  onTagTap,
  onPhotoTap,
  pendingPoint,
}: {
  src: string;
  items: TaggedItem[];
  activeTag?: number | null;
  /** Makes each number a button, e.g. to take a wrong detection out. */
  onTagTap?: (tag: number) => void;
  onPhotoTap?: (point: { x: number; y: number }) => void;
  pendingPoint?: { x: number; y: number } | null;
}) {
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const [natural, setNatural] = useState({ width: 0, height: 0 });
  const scale =
    natural.width && natural.height && frame.width && frame.height
      ? Math.min(frame.width / natural.width, frame.height / natural.height)
      : 0;
  const fitted = { width: natural.width * scale, height: natural.height * scale };

  return (
    <View
      style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}
      onLayout={(e) => setFrame(e.nativeEvent.layout)}
    >
      <Image source={{ uri: src }} blurRadius={24} style={[StyleSheet.absoluteFill, { opacity: 0.6 }]} resizeMode="cover" />
      <Pressable
        testID="tagged-photo-area"
        disabled={!onPhotoTap}
        style={scale ? fitted : { width: '100%', height: '100%' }}
        onPress={(e) => {
          if (!onPhotoTap || !fitted.width || !fitted.height) return;
          onPhotoTap({
            x: Math.min(Math.max(e.nativeEvent.locationX / fitted.width, 0), 1),
            y: Math.min(Math.max(e.nativeEvent.locationY / fitted.height, 0), 1),
          });
        }}
      >
        <Image
          testID="tagged-photo"
          source={{ uri: src }}
          style={{ width: '100%', height: '100%' }}
          resizeMode="contain"
          onLoad={(e) => {
            const source = e.nativeEvent.source as { width?: number; height?: number } | undefined;
            if (source?.width && source.height) {
              setNatural({ width: source.width, height: source.height });
              return;
            }
            Image.getSize(src, (width, height) => setNatural({ width, height }), () => undefined);
          }}
        />
        {scale > 0
          ? items.map((item) => {
              const active = activeTag === item.tag;
              const size = active ? 36 : 28;
              const left = ((item.box.x_min + item.box.x_max) / 2) * fitted.width - size / 2;
              const top = ((item.box.y_min + item.box.y_max) / 2) * fitted.height - size / 2;
              return (
                <Pressable
                  key={item.tag}
                  testID={`tag-${item.tag}`}
                  disabled={!onTagTap}
                  accessibilityLabel={onTagTap ? `Item ${item.tag}: not food? Tap to remove` : `Item ${item.tag}`}
                  onPress={() => onTagTap?.(item.tag)}
                  style={{
                    position: 'absolute',
                    left,
                    top,
                    width: size,
                    height: size,
                    borderRadius: size / 2,
                    backgroundColor: item.color ?? '#D1FF52',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: active ? 3 : 0,
                    borderColor: '#ffffff',
                    shadowColor: '#000',
                    shadowOpacity: 0.35,
                    shadowRadius: 4,
                    shadowOffset: { width: 0, height: 2 },
                    elevation: 3,
                  }}
                >
                  <Text style={{ fontSize: active ? 15 : 13, fontWeight: '700', color: item.color ? '#ffffff' : '#14361B' }}>{item.tag}</Text>
                </Pressable>
              );
            })
          : null}
        {scale > 0 && pendingPoint ? (
          <View
            testID="tagged-photo-pending"
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: pendingPoint.x * fitted.width - 16,
              top: pendingPoint.y * fitted.height - 16,
              width: 32,
              height: 32,
              borderRadius: 16,
              borderWidth: 3,
              borderColor: '#ffffff',
              backgroundColor: 'rgba(209,255,82,0.6)',
            }}
          />
        ) : null}
      </Pressable>
    </View>
  );
}
