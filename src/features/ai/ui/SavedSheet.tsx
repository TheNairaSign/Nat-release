import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { SavedDivaCard } from '@/core/ai';
import { instructionSteps, toggledTips, type SavedBinTip } from '@/core/town';
import { useTheme } from '@/shared/theme';
import { Text } from '@/shared/ui';
import { AlertTriangleGlyph, XGlyph } from '@/shared/ui/icons/featherGlyphs';
import { HeartGlyph, LandmarkGlyph } from '@/shared/ui/icons/whereGlyphs';

function SectionTitle({ children }: { children: string }) {
  const theme = useTheme();
  return (
    <Text
      style={{
        fontSize: 12,
        fontFamily: theme.font.semibold,
        color: '#64748b',
        textTransform: 'uppercase',
        letterSpacing: 0.3,
      }}
    >
      {children}
    </Text>
  );
}

function SavedButton({ label, town, onPress, testID }: { label: string; town: boolean; onPress: () => void; testID: string }) {
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        height: 26,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: town ? '#B8B8D5' : 'rgba(0,0,0,0.12)',
        backgroundColor: '#ffffff',
        paddingHorizontal: 10,
      }}
    >
      <Text style={{ fontSize: 13, color: '#1E0D2A' }}>Saved</Text>
      <HeartGlyph color="#AC0056" size={12} />
    </Pressable>
  );
}

function TownLabel({ name }: { name: string }) {
  const theme = useTheme();
  return (
    <View style={{ marginBottom: 4, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <LandmarkGlyph color="#4B4DA8" size={12} />
      <Text style={{ fontSize: 12, fontFamily: theme.font.semibold, color: '#4B4DA8' }}>{name}</Text>
    </View>
  );
}

function Steps({ steps, prefix }: { steps: string[]; prefix: (i: number) => string }) {
  const theme = useTheme();
  return (
    <View style={{ marginTop: 8, gap: 4 }}>
      {steps.map((step, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
          <Text style={{ fontSize: 13.5, lineHeight: 18, fontFamily: theme.font.semibold, color: '#1A1A2E' }}>
            {prefix(i)}
          </Text>
          <Text style={{ flex: 1, fontSize: 13.5, lineHeight: 18, color: '#1A1A2E' }}>{step}</Text>
        </View>
      ))}
    </View>
  );
}

const capitalize = (s: string) => s.replace(/(^|\s)\S/g, (c) => c.toUpperCase());

export function SavedSheet({
  cards,
  tips,
  onCards,
  onTips,
  onClose,
}: {
  cards: SavedDivaCard[];
  tips: SavedBinTip[];
  onCards: (cards: SavedDivaCard[]) => void;
  onTips: (tips: SavedBinTip[]) => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const empty = cards.length === 0 && tips.length === 0;
  const item = (town: boolean) => ({
    borderRadius: 18,
    borderWidth: 1,
    borderColor: town ? '#C8CAEC' : 'rgba(0,0,0,0.06)',
    backgroundColor: town ? '#EEEEFC' : '#F7F8F4',
    paddingHorizontal: 16,
    paddingVertical: 12,
  });

  return (
    <View
      testID="saved-sheet"
      accessibilityLabel="Saved"
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#ffffff' }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 16,
          paddingTop: Math.max(12, insets.top),
          paddingBottom: 12,
          borderBottomWidth: 1,
          borderBottomColor: 'rgba(0,0,0,0.05)',
        }}
      >
        <Text style={{ flex: 1, fontSize: 17, fontFamily: theme.font.bold, color: '#111111' }}>Saved</Text>
        <Pressable
          testID="saved-sheet-close"
          onPress={onClose}
          hitSlop={8}
          accessibilityLabel="Close saved"
          style={{ padding: 8 }}
        >
          <XGlyph color="#64748b" size={20} />
        </Pressable>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 16 + insets.bottom, gap: 24 }}
      >
        {empty ? (
          <Text style={{ paddingTop: 40, textAlign: 'center', fontSize: 14, lineHeight: 22, color: '#64748b' }}>
            Nothing saved yet. Tap Save on a DiVA answer, or &quot;Save this&quot; on your town&apos;s bin guide, to keep
            it here.
          </Text>
        ) : null}

        {cards.length > 0 ? (
          <View>
            <SectionTitle>From DiVA</SectionTitle>
            <View style={{ marginTop: 8, gap: 10 }}>
              {cards.map((card) => (
                <View key={card.key} testID="saved-card" style={item(Boolean(card.town))}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      {card.town ? <TownLabel name={`From ${card.town}`} /> : null}
                      <Text style={{ fontSize: 15, fontFamily: theme.font.semibold, color: '#1A1A2E' }}>
                        {capitalize(card.item)}
                      </Text>
                    </View>
                    <SavedButton
                      testID="saved-card-remove"
                      label={`Remove ${card.item}`}
                      town={false}
                      onPress={() => onCards(cards.filter((c) => c.key !== card.key))}
                    />
                  </View>
                  {card.summary ? (
                    <Text style={{ marginTop: 6, fontSize: 14, lineHeight: 19, color: '#1A1A2E' }}>{card.summary}</Text>
                  ) : null}
                  {card.steps.length > 0 ? <Steps steps={card.steps} prefix={(i) => `${i + 1}.`} /> : null}
                  {card.caution ? (
                    <View
                      style={{
                        marginTop: 8,
                        flexDirection: 'row',
                        gap: 8,
                        borderRadius: 12,
                        backgroundColor: '#FFF4DC',
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                      }}
                    >
                      <View style={{ marginTop: 2 }}>
                        <AlertTriangleGlyph color="#7A4B00" size={16} />
                      </View>
                      <Text style={{ flex: 1, fontSize: 13, lineHeight: 18, color: '#7A4B00' }}>{card.caution}</Text>
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {tips.length > 0 ? (
          <View>
            <SectionTitle>Bin guides</SectionTitle>
            <View style={{ marginTop: 8, gap: 10 }}>
              {tips.map((tip) => {
                const steps = instructionSteps(tip.instruction);
                return (
                  <View key={`${tip.town}|${tip.bin}|${tip.material}`} testID="saved-tip" style={item(true)}>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <TownLabel name={tip.town} />
                        <Text style={{ fontSize: 15, fontFamily: theme.font.semibold, color: '#1A1A2E' }}>
                          {capitalize(tip.material)} · {tip.bin}
                        </Text>
                      </View>
                      <SavedButton
                        testID="saved-tip-remove"
                        label={`Remove ${tip.material} in ${tip.bin}`}
                        town
                        onPress={() => onTips(toggledTips(tips, tip))}
                      />
                    </View>
                    {steps.length > 0 ? <Steps steps={steps} prefix={(i) => `Step ${i + 1}`} /> : null}
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
