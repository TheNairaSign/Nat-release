import { useCallback, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, TextInput, View } from 'react-native';

import {
  hasTip,
  instructionSteps,
  townTitleSize,
  type MyTown,
  type SavedBinTip,
  type TownBin,
} from '@/core/town';
import { useSpeechInput } from '@/shared/hooks/use-speech-input';
import { useTheme } from '@/shared/theme';
import { Text } from '@/shared/ui';
import {
  ArrowRightGlyph,
  CameraGlyph,
  HeartOutlineFeatherGlyph,
  MicGlyph,
} from '@/shared/ui/icons/featherGlyphs';
import { HeartGlyph, LandmarkGlyph } from '@/shared/ui/icons/whereGlyphs';

import { CARD_HEIGHT } from './ActionCard';

const CARD = '#C8CAEC';

function Seal({ town, size = 32 }: { town: MyTown; size?: number }) {
  return (
    <View style={{ width: size, height: size }}>
      {town.logo ? (
        <Image
          source={{ uri: town.logo }}
          accessibilityLabel={`${town.name} seal`}
          style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: '#FFFFFF' }}
        />
      ) : (
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: 1,
            borderColor: '#FFFFFF',
            backgroundColor: '#1C1027',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <LandmarkGlyph color={CARD} size={size / 2} />
        </View>
      )}
      <View
        style={{
          position: 'absolute',
          bottom: -2,
          right: -4,
          width: 13,
          height: 13,
          borderRadius: 7,
          backgroundColor: '#1E0D2A',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontSize: 10, lineHeight: 12, color: '#FFFFFF', fontWeight: '700' }}>+</Text>
      </View>
    </View>
  );
}

function BinChip({ bin, picked, onPress }: { bin: TownBin; picked: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      testID={`town-bin-${bin._id}`}
      accessibilityState={{ selected: picked }}
      onPress={onPress}
      style={{
        height: 30,
        paddingHorizontal: 12,
        gap: 6,
        borderRadius: 999,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: picked ? '#010B02' : '#FFFFFF',
      }}
    >
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: bin.color }} />
      <Text style={{ fontSize: 16, lineHeight: 18, fontFamily: theme.font.bold, color: picked ? '#FFFFFF' : '#010B02' }}>
        {bin.name}
      </Text>
    </Pressable>
  );
}

function AskTownBar({ town, onAsk, width = 250 }: { town: MyTown; onAsk: (question: string) => void; width?: number }) {
  const [draft, setDraft] = useState('');
  const speech = useSpeechInput(useCallback((text: string) => setDraft(text), []));
  const send = () => {
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    onAsk(text);
  };
  return (
    <View
      testID="town-ask-bar"
      style={{
        height: 40,
        width: '100%',
        maxWidth: width,
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: '#A9ABD3',
        backgroundColor: '#BABCDB',
        paddingLeft: 8,
        paddingRight: 10,
      }}
    >
      <Pressable
        onPress={speech.toggle}
        accessibilityLabel={speech.listening ? 'Stop listening' : 'Ask by voice'}
        style={{ padding: 4, borderRadius: 999, backgroundColor: speech.listening ? 'rgba(255,255,255,0.6)' : 'transparent' }}
      >
        <MicGlyph color="#797391" size={18} />
      </Pressable>
      <TextInput
        testID="town-ask-input"
        value={draft}
        onChangeText={setDraft}
        onSubmitEditing={send}
        returnKeyType="send"
        placeholder={speech.listening ? 'Listening…' : `Ask ${town.name} waste AI`}
        placeholderTextColor="#797391"
        accessibilityLabel={`Ask ${town.name} waste AI`}
        style={{ flex: 1, minWidth: 0, fontSize: 15, color: '#1E0D2A', textAlign: 'center', paddingVertical: 0 }}
      />
      <Pressable testID="town-ask-send" onPress={send} accessibilityLabel="Ask" hitSlop={8}>
        <ArrowRightGlyph color="#000000" size={20} strokeWidth={3} />
      </Pressable>
    </View>
  );
}

function SnapItButton({ onPress }: { onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      testID="town-snap-it"
      onPress={onPress}
      style={({ pressed }) => ({
        height: 44,
        paddingHorizontal: 22,
        borderRadius: 999,
        backgroundColor: '#1C1027',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      <CameraGlyph color="#D3FD5D" size={22} />
      <Text style={{ fontSize: 17, fontFamily: theme.font.medium, color: '#FFFFFF' }}>Snap it</Text>
    </Pressable>
  );
}

export function TownBinsCard({
  town,
  tips,
  onToggleTip,
  onAsk,
  onSnap,
  onOpenBin,
}: {
  town: MyTown;
  tips: SavedBinTip[];
  onToggleTip: (tip: SavedBinTip) => void;
  onAsk: (question: string) => void;
  onSnap: () => void;
  onOpenBin: (binId: string) => void;
}) {
  const theme = useTheme();
  const [openBinId, setOpenBinId] = useState<string | null>(null);
  const [material, setMaterial] = useState<string | null>(null);
  const openBin = town.bins.find((b) => b._id === openBinId) ?? null;
  const taken = useMemo(
    () => (openBin ? openBin.materials.filter((m) => m.accepted !== false) : []),
    [openBin],
  );
  const rule = taken.find((m) => m.material === material) ?? taken[0] ?? null;
  const steps = instructionSteps(rule?.instruction);
  const tip: SavedBinTip | null =
    openBin && rule
      ? { town: town.name, bin: openBin.name, material: rule.material, instruction: rule.instruction ?? '' }
      : null;
  const saved = tip ? hasTip(tips, tip) : false;
  const townWord = town.name.toLowerCase();
  const titleSize = townTitleSize(townWord);
  const titleStyle = {
    maxWidth: 290,
    fontFamily: theme.font.semibold,
    color: '#010B02',
    textAlign: 'center' as const,
  };

  const pickBin = (id: string) => {
    if (openBinId === id) {
      setOpenBinId(null);
      return;
    }
    onOpenBin(id);
    setOpenBinId(id);
    setMaterial(null);
  };

  const chips = (
    <ScrollView
      horizontal
      nestedScrollEnabled
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 16, gap: 12 }}
    >
      {town.bins.map((bin, i) => (
        <BinChip
          key={bin._id}
          bin={bin}
          picked={openBinId ? bin._id === openBinId : i === 0}
          onPress={() => pickBin(bin._id)}
        />
      ))}
    </ScrollView>
  );

  if (town.bins.length === 0) {
    return (
      <View
        testID="town-no-bins-card"
        style={{
          height: CARD_HEIGHT,
          width: '100%',
          borderRadius: 39,
          backgroundColor: CARD,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 32,
        }}
      >
        <Text style={{ fontSize: 16, lineHeight: 20, color: '#1E0D2A' }}>Does it go into</Text>
        <Text numberOfLines={1} style={[titleStyle, titleSize]}>
          {townWord} bins?
        </Text>
        <Text
          style={{ marginTop: 16, maxWidth: 260, fontSize: 16, lineHeight: 22, color: 'rgba(30,13,42,0.75)', textAlign: 'center' }}
        >
          {`${town.name} hasn't added its bins yet.`}
        </Text>
      </View>
    );
  }

  if (!openBin) {
    return (
      <View
        testID="town-bins-card"
        style={{
          height: CARD_HEIGHT,
          width: '100%',
          borderRadius: 39,
          backgroundColor: CARD,
          alignItems: 'center',
          justifyContent: 'center',
          paddingBottom: 18,
          overflow: 'visible',
        }}
      >
        <Text style={{ fontSize: 16, lineHeight: 20, color: '#1E0D2A' }}>Does it go into</Text>
        <Text numberOfLines={1} style={[titleStyle, titleSize]}>
          {townWord} bins?
        </Text>
        <View style={{ marginTop: 12, width: '100%' }}>{chips}</View>
        <View style={{ marginTop: 18, width: '100%', paddingHorizontal: 16 }}>
          <AskTownBar town={town} onAsk={onAsk} />
        </View>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: -22, zIndex: 20, alignItems: 'center' }}>
          <SnapItButton onPress={onSnap} />
        </View>
      </View>
    );
  }

  return (
    <View
      testID="town-bins-guide"
      style={{
        width: '100%',
        minHeight: CARD_HEIGHT,
        borderRadius: 39,
        backgroundColor: CARD,
        paddingHorizontal: 28,
        paddingTop: 16,
        paddingBottom: 48,
        overflow: 'visible',
      }}
    >
      <View style={{ alignItems: 'center' }}>
        <Seal town={town} />
        <Text style={{ marginTop: 6, fontSize: 16, lineHeight: 20, color: '#1E0D2A' }}>What goes into</Text>
        <Text numberOfLines={1} style={[titleStyle, { fontSize: 30, lineHeight: 36 }]}>
          {townWord}
        </Text>
      </View>
      <View style={{ marginHorizontal: -28, marginTop: 10 }}>{chips}</View>

      <Text style={{ marginTop: 20, paddingHorizontal: 8, fontSize: 16, color: '#1E0D2A' }}>
        Tap for specific instructions
      </Text>
      <ScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        style={{ marginTop: 12 }}
        contentContainerStyle={{ gap: 10 }}
      >
        {taken.length === 0 ? (
          <Text style={{ fontSize: 15, color: 'rgba(30,13,42,0.7)' }}>
            {`${town.name} hasn't listed this bin's materials yet.`}
          </Text>
        ) : (
          taken.map((m) => {
            const on = rule?.material === m.material;
            return (
              <Pressable
                key={m.material}
                testID={`town-material-${m.material}`}
                accessibilityState={{ selected: on }}
                onPress={() => setMaterial(m.material)}
                style={{
                  height: 30,
                  paddingHorizontal: 14,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: '#010B02',
                  justifyContent: 'center',
                  backgroundColor: on ? '#010B02' : 'transparent',
                }}
              >
                <Text style={{ fontSize: 16, lineHeight: 18, fontFamily: theme.font.bold, color: on ? CARD : '#010B02' }}>
                  {m.material.charAt(0).toUpperCase() + m.material.slice(1)}
                </Text>
              </Pressable>
            );
          })
        )}
      </ScrollView>

      {rule ? (
        <View testID="town-bin-steps" style={{ marginTop: 28, gap: 16 }}>
          {(steps.length ? steps : [`${rule.material} goes in the ${openBin.name}.`]).map((step, i) => (
            <View key={i}>
              <Text style={{ fontSize: 16, lineHeight: 20, color: '#1E0D2A', fontFamily: theme.font.bold }}>
                Step {i + 1}
              </Text>
              <Text style={{ fontSize: 16, lineHeight: 20, color: '#1E0D2A' }}>{step}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {tip ? (
        <View style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1, height: 0, borderTopWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(30,13,42,0.6)' }} />
          <Pressable
            testID="town-tip-save"
            accessibilityState={{ selected: saved }}
            onPress={() => onToggleTip(tip)}
            style={{
              height: 23,
              paddingHorizontal: 10,
              gap: 8,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: '#797391',
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 13, color: '#1E0D2A' }}>{saved ? 'Saved' : 'Save this'}</Text>
            {saved ? (
              <HeartGlyph color="#AC0056" size={12} />
            ) : (
              <HeartOutlineFeatherGlyph color="#1E0D2A" size={12} strokeWidth={2.5} />
            )}
          </Pressable>
        </View>
      ) : null}

      <View style={{ marginTop: 32 }}>
        <AskTownBar town={town} onAsk={onAsk} />
      </View>
      <View style={{ position: 'absolute', right: 12, bottom: -22, zIndex: 20 }}>
        <SnapItButton onPress={onSnap} />
      </View>
    </View>
  );
}
