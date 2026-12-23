import type { ReactNode } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';

import { capitalizeChip } from '@/core/materials';
import { binTakingMaterial, chipTextColor, type MyTown, type TownBin } from '@/core/town';
import { useTheme } from '@/shared/theme';
import { CameraGlyph, CheckGlyph } from '@/shared/ui/icons/featherGlyphs';
import { TrashGlyph } from '@/shared/ui/icons/groceryGlyphs';
import { Text } from '@/shared/ui/Text';

export const CURBSIDE_CARD_BG = '#FDE8DA';
const TOWN_CARD_BG = '#C8CAEC';

export function CurbsideCard({
  count,
  ready,
  onFocus,
  onPost,
}: {
  count: number;
  ready: boolean;
  onFocus: () => void;
  onPost: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      testID="where-curbside-card"
      onPress={onFocus}
      style={{
        minHeight: theme.layout.whereCardMinHeight,
        backgroundColor: CURBSIDE_CARD_BG,
        borderRadius: theme.radius.card28,
        padding: 20,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        style={{
          fontSize: 21.6,
          fontFamily: theme.font.bold,
          color: theme.color.text,
          textAlign: 'center',
          lineHeight: 27,
          letterSpacing: -0.54,
        }}
      >
        Curbside
      </Text>
      <Text variant="small" muted numberOfLines={2} style={{ marginTop: 4, textAlign: 'center' }}>
        Free things left out near you
      </Text>
      <Text style={{ marginTop: 2, fontSize: 12.8, color: '#64748b', textAlign: 'center' }}>
        Posts fade after 3 days, gone after 7
      </Text>
      <View style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View
          testID="where-curbside-count"
          style={{
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: theme.radius.pill,
            backgroundColor: 'rgba(255,255,255,0.9)',
            borderWidth: 1,
            borderColor: 'rgba(0,0,0,0.05)',
          }}
        >
          <Text variant="small" style={{ fontFamily: theme.font.semibold, color: theme.color.label }}>
            {ready ? `${count} near you` : 'Looking…'}
          </Text>
        </View>
        <Pressable
          testID="where-curbside-post"
          accessibilityRole="button"
          onPress={() => {
            onFocus();
            onPost();
          }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: theme.radius.pill,
            backgroundColor: '#1C1027',
          }}
        >
          <CameraGlyph color="#D3FD5D" size={16} />
          <Text variant="small" style={{ fontFamily: theme.font.semibold, color: '#ffffff' }}>
            Post
          </Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

function BinPicture({ bin, size }: { bin: TownBin; size: number }) {
  return bin.photoUrl ? (
    <Image source={{ uri: bin.photoUrl }} style={{ width: size, height: size }} resizeMode="contain" />
  ) : (
    <TrashGlyph color={bin.color || '#1E0D2A'} size={size} />
  );
}

function BinTile({ children }: { children: ReactNode }) {
  return (
    <View
      style={{
        width: 64,
        borderRadius: 16,
        backgroundColor: '#ffffff',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
        paddingVertical: 6,
        gap: 2,
      }}
    >
      {children}
    </View>
  );
}

function TileLabel({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <Text
      numberOfLines={1}
      style={{ fontSize: 9.5, fontFamily: theme.font.semibold, color: '#334155', textAlign: 'center' }}
    >
      {children}
    </Text>
  );
}

function BinInfo({
  bins,
  material,
  place,
  onSeeOptions,
}: {
  bins: TownBin[];
  material: string | null;
  place: string;
  onSeeOptions: () => void;
}) {
  const theme = useTheme();
  const row = (body: ReactNode, side?: ReactNode) => (
    <View testID="where-town-bin-info" style={{ marginTop: 10, minHeight: 58, flexDirection: 'row', gap: 8 }}>
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          borderRadius: 16,
          backgroundColor: 'rgba(0,0,0,0.06)',
          paddingHorizontal: 12,
          paddingVertical: 8,
        }}
      >
        {body}
      </View>
      {side}
    </View>
  );
  const line = (text: string) => (
    <ScrollView
      style={{ flex: 1, maxHeight: 85 }}
      nestedScrollEnabled
      showsVerticalScrollIndicator={false}
      testID="where-town-bin-text"
    >
      <Text style={{ fontSize: 12.5, lineHeight: 17, color: '#0f172a' }}>{text}</Text>
    </ScrollView>
  );
  if (!bins.length) return row(line(`${place} hasn't added its bins yet.`));
  if (!material) {
    return row(
      line('Pick a material to see which bin it goes in.'),
      <BinTile>
        <View style={{ flexDirection: 'row' }}>
          {bins.slice(0, 3).map((bin, i) => (
            <View
              key={bin._id}
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: '#ffffff',
                alignItems: 'center',
                justifyContent: 'center',
                marginLeft: i === 0 ? 0 : -8,
              }}
            >
              <BinPicture bin={bin} size={24} />
            </View>
          ))}
        </View>
        <TileLabel>{`${bins.length} bin${bins.length === 1 ? '' : 's'}`}</TileLabel>
      </BinTile>,
    );
  }
  const found = binTakingMaterial(bins, material);
  if (!found) {
    return row(
      <>
        {line(`Not in ${place}'s bins.`)}
        <Pressable
          testID="where-town-see-options"
          onPress={onSeeOptions}
          style={{ borderRadius: theme.radius.pill, backgroundColor: '#ffffff', paddingHorizontal: 12, paddingVertical: 6 }}
        >
          <Text style={{ fontSize: 11, fontFamily: theme.font.semibold, color: '#1A1A1A' }}>See options</Text>
        </Pressable>
      </>,
    );
  }
  return row(
    line(found.instruction || `${capitalizeChip(material)} goes in ${found.bin.name}.`),
    <BinTile>
      <BinPicture bin={found.bin} size={36} />
      <TileLabel>{found.bin.name}</TileLabel>
    </BinTile>,
  );
}

export function WhereTownCard({
  town,
  chips,
  selectedMaterial,
  onSelectMaterial,
  eventsCount,
  eventsReady,
  onFocus,
  onSeeOptions,
  onChipGesture,
}: {
  town: MyTown;
  chips: string[];
  selectedMaterial: string | null;
  onSelectMaterial: (material: string | null) => void;
  eventsCount: number;
  eventsReady: boolean;
  onFocus: () => void;
  onSeeOptions: () => void;
  onChipGesture: (active: boolean) => void;
}) {
  const theme = useTheme();
  const displayTown = town.name.replace(/\s+public works$/i, '').trim() || town.name;
  const place = displayTown.replace(/\s+town$/i, '').trim() || 'This town';
  const binColor = (material: string) => binTakingMaterial(town.bins, material)?.bin.color ?? null;
  return (
    <Pressable
      testID="where-town-card"
      onPress={onFocus}
      style={{
        minHeight: theme.layout.whereCardMinHeight,
        backgroundColor: TOWN_CARD_BG,
        borderRadius: 22,
        padding: 14,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Text
          numberOfLines={1}
          style={{ flex: 1, fontSize: 15, fontFamily: theme.font.bold, color: '#0f172a', letterSpacing: -0.3 }}
        >
          {displayTown}
        </Text>
        <View
          testID="where-town-subscribed"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingLeft: 12,
            paddingRight: 8,
            paddingVertical: 6,
            borderRadius: theme.radius.pill,
            backgroundColor: '#5F5AC8',
          }}
        >
          <Text style={{ fontSize: 11, fontFamily: theme.font.semibold, color: '#ffffff' }}>Subscribed</Text>
          <View
            style={{
              width: 16,
              height: 16,
              borderRadius: 8,
              backgroundColor: 'rgba(255,255,255,0.2)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CheckGlyph color="#ffffff" size={12} />
          </View>
        </View>
      </View>
      <ScrollView
        horizontal
        nestedScrollEnabled
        directionalLockEnabled
        showsHorizontalScrollIndicator={false}
        onTouchStart={() => onChipGesture(true)}
        onTouchEnd={() => onChipGesture(false)}
        onTouchCancel={() => onChipGesture(false)}
        onMomentumScrollEnd={() => onChipGesture(false)}
        style={{ marginTop: 10 }}
        contentContainerStyle={{ gap: 6, alignItems: 'center', paddingRight: 8 }}
      >
        {['All', ...chips].map((chip) => {
          const value = chip === 'All' ? null : chip;
          const active = selectedMaterial === value;
          const color = value ? binColor(value) : null;
          const coloured = Boolean(color && active);
          return (
            <Pressable
              key={chip}
              testID={`where-town-chip-${chip}`}
              onPress={() => {
                onFocus();
                onSelectMaterial(value);
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: theme.radius.pill,
                borderWidth: 1,
                borderColor: active ? '#1A1A1A' : 'rgba(0,0,0,0.1)',
                backgroundColor: coloured ? color! : active ? '#1A1A1A' : 'rgba(255,255,255,0.9)',
              }}
            >
              {color && !active ? (
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
              ) : null}
              <Text
                style={{
                  fontSize: 12,
                  fontFamily: theme.font.semibold,
                  color: coloured ? chipTextColor(color!) : active ? '#ffffff' : '#1e293b',
                }}
              >
                {value ? capitalizeChip(value) : 'All'}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {eventsReady && eventsCount > 0 ? (
        <Text style={{ marginTop: 6, fontSize: 10.5, fontFamily: theme.font.medium, color: '#475569' }}>
          {`${eventsCount} town event${eventsCount === 1 ? '' : 's'}`}
        </Text>
      ) : null}
      <BinInfo bins={town.bins} material={selectedMaterial} place={place} onSeeOptions={onSeeOptions} />
    </Pressable>
  );
}
