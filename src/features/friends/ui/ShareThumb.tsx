import { Image, View } from 'react-native';

import type { FriendShare } from '@/core/friends';
import { PackageGlyph, ShoppingBagGlyph } from '@/shared/ui/icons/featherGlyphs';

export function ShareThumb({ share, size = 64 }: { share: FriendShare; size?: number }) {
  if (!share.imageUrl) {
    const Icon = share.kind === 'food' ? ShoppingBagGlyph : PackageGlyph;
    return (
      <View
        testID={`share-thumb-${share.kind === 'food' ? 'bag' : 'box'}`}
        style={{
          width: size,
          height: size,
          borderRadius: 16,
          backgroundColor: '#F1EEE6',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon color="rgba(26,26,26,0.5)" size={size * 0.4} />
      </View>
    );
  }
  const b = share.box;
  const w = b ? Math.max(b.xMax - b.xMin, 0.05) : 1;
  const h = b ? Math.max(b.yMax - b.yMin, 0.05) : 1;
  return (
    <View
      testID="share-thumb-photo"
      accessibilityLabel={share.name}
      style={{ width: size, height: size, borderRadius: 16, overflow: 'hidden', backgroundColor: '#F1EEE6' }}
    >
      <Image
        source={{ uri: share.imageUrl }}
        resizeMode={b ? 'stretch' : 'cover'}
        style={{
          position: 'absolute',
          width: size / w,
          height: size / h,
          left: b ? -(b.xMin * size) / w : 0,
          top: b ? -(b.yMin * size) / h : 0,
        }}
      />
    </View>
  );
}
