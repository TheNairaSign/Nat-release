import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isAllowanceUsedUp } from '@/core/allowance';
import { nearestInCrop, tapCrop, type IdentifiedItem } from '@/core/snapdivert';
import {
  binTint,
  itemInstruction,
  sortIntoBins,
  townContext,
  type MyTown,
  type SortedBin,
  type TownBin,
} from '@/core/town';
import { askDivaWith } from '@/features/ai';
import { GroceryAppHeader, GroceryHeaderLink, VoiceBars, uploadCartPhoto } from '@/features/grocery';
import { createSnapSession, identify } from '@/features/snapdivert';
import { useQuery } from '@/shared/api';
import { readHttpErrorMessage } from '@/shared/api/errors';
import { fetchMyTown, myTownQueryKey } from '@/shared/api/my-town';
import { unwrapDataObject } from '@/shared/api/unwrap';
import { useDeveloperMode } from '@/shared/hooks/use-developer-mode';
import { usePorts } from '@/shared/hooks/use-ports';
import { useSpeechInput } from '@/shared/hooks/use-speech-input';
import { useTheme } from '@/shared/theme';
import { KeyboardAvoider, Text } from '@/shared/ui';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import {
  CameraViewfinder,
  preparePhoto,
  type CameraViewfinderHandle,
  type PreparedPhoto,
} from '@/shared/ui/CameraViewfinder';
import { TaggedPhoto } from '@/shared/ui/TaggedPhoto';
import { PlusGlyph } from '@/shared/ui/icons/featherGlyphs';
import { LandmarkGlyph } from '@/shared/ui/icons/whereGlyphs';

type Phase = 'capture' | 'working' | 'results' | 'error';

const RESULTS_KEY = 'townbins:results';
const RESULTS_FOR_MS = 30 * 60 * 1000;
const NOT_ACCEPTED = '#DC3545';

type SavedResults = { photoUrl: string; items: IdentifiedItem[]; savedAt: number };

function TownSeal({ town, size }: { town: MyTown; size: number }) {
  return (
    <View style={{ width: size, height: size }}>
      {town.logo ? (
        <Image
          source={{ uri: town.logo }}
          style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: '#FFFFFF' }}
        />
      ) : (
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: '#C8CAEC',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <LandmarkGlyph color="#1C1027" size={size / 2} />
        </View>
      )}
      <View
        style={{
          position: 'absolute',
          right: -2,
          bottom: -2,
          width: 18,
          height: 18,
          borderRadius: 9,
          backgroundColor: '#1E0D2A',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <PlusGlyph color="#FFFFFF" size={12} />
      </View>
    </View>
  );
}

function ClarityBar({ onAsk }: { onAsk: (question: string) => void }) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState('');
  const speech = useSpeechInput(useCallback((text: string) => setDraft(text), []));
  const send = () => {
    const text = draft.trim();
    if (text) onAsk(text);
  };
  return (
    <View style={{ position: 'absolute', left: 16, right: 16, bottom: 16 + insets.bottom, zIndex: 20 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          borderRadius: 28,
          borderWidth: 1,
          borderColor: '#D1FF52',
          backgroundColor: '#EBFEB5',
          paddingHorizontal: 12,
          paddingVertical: 8,
        }}
      >
        <Image
          source={require('../../../../assets/images/natcycle-ai.png')}
          style={{ width: 32, height: 32, borderRadius: 16 }}
        />
        <TextInput
          testID="town-clarity-input"
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={send}
          returnKeyType="send"
          placeholder={speech.listening ? 'Listening…' : 'Do you need clarity?'}
          placeholderTextColor="rgba(30,13,42,0.7)"
          accessibilityLabel="Ask DiVA"
          style={{ flex: 1, minWidth: 0, paddingVertical: 6, fontSize: 16, color: '#1A3A12' }}
        />
        <Pressable
          accessibilityLabel={speech.listening ? 'Stop listening' : 'Ask by voice'}
          onPress={speech.toggle}
          style={{
            borderRadius: 999,
            padding: 8,
            ...(speech.listening ? { backgroundColor: '#D1FF52', borderWidth: 2, borderColor: '#B7E534' } : {}),
          }}
        >
          <VoiceBars active={speech.listening} fast={speech.listening} />
        </Pressable>
      </View>
    </View>
  );
}

function BinCard({
  group,
  bins,
  showInstructions,
  onOtherWays,
}: {
  group: SortedBin<IdentifiedItem>;
  bins: TownBin[];
  showInstructions: boolean;
  onOtherWays: () => void;
}) {
  const theme = useTheme();
  const color = group.bin?.color ?? NOT_ACCEPTED;
  const n = group.items.length;
  const notes =
    showInstructions && group.bin
      ? group.items.flatMap((item) => {
          const text = itemInstruction(item.material, item.label, bins);
          return text ? [{ item, text }] : [];
        })
      : [];
  return (
    <View
      testID="town-bin-group"
      style={{
        flexDirection: 'row',
        alignItems: 'stretch',
        gap: 12,
        borderRadius: 22,
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: binTint(color, group.bin ? 0.1 : 0.22),
      }}
    >
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontSize: 16, fontFamily: theme.font.semibold, color: '#010B02' }}>
          {group.bin ? group.bin.name : 'Not accepted'}
        </Text>
        <View style={{ marginTop: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {group.items.map((item) => (
            <View
              key={item.tag}
              accessibilityLabel={item.label}
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: group.bin ? color : '#B7E534',
              }}
            >
              <Text style={{ fontSize: 13, fontFamily: theme.font.bold, color: '#FFFFFF' }}>{item.tag}</Text>
            </View>
          ))}
        </View>
        <Text numberOfLines={1} style={{ marginTop: 6, fontSize: 12, color: 'rgba(30,13,42,0.7)' }}>
          {group.items.map((i) => i.label).join(', ')}
        </Text>
        {notes.length > 0 ? (
          <View testID="town-item-instructions" style={{ marginTop: 8, gap: 6 }}>
            {notes.map(({ item, text }) => (
              <View key={item.tag} style={{ flexDirection: 'row', gap: 8 }}>
                <View
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: color,
                  }}
                >
                  <Text style={{ fontSize: 10, fontFamily: theme.font.bold, color: '#FFFFFF' }}>{item.tag}</Text>
                </View>
                <Text style={{ flex: 1, fontSize: 12, lineHeight: 16, color: '#1E0D2A' }}>{text}</Text>
              </View>
            ))}
          </View>
        ) : null}
        <View style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Text style={{ fontSize: 15, fontFamily: theme.font.semibold, color: '#010B02' }}>
            {n} {n === 1 ? 'item' : 'items'}
          </Text>
          <Pressable testID="town-other-ways" onPress={onOtherWays}>
            <Text style={{ fontSize: 13, color: '#1F5D20' }}>Other ways to divert?</Text>
          </Pressable>
        </View>
      </View>
      <View
        style={{
          width: 64,
          borderRadius: 14,
          borderWidth: 2,
          borderColor: binTint(color, 0.35),
          backgroundColor: '#FFFFFF',
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {group.bin?.photoUrl ? (
          <Image source={{ uri: group.bin.photoUrl }} accessibilityLabel={group.bin.name} style={{ width: '100%', height: '100%' }} />
        ) : (
          <View style={{ width: 32, height: 40, borderRadius: 5, backgroundColor: color }} />
        )}
      </View>
    </View>
  );
}

async function fetchScannerProfile(
  http: ReturnType<typeof usePorts>['http'],
): Promise<{ firstName: string | null; townId: string | null }> {
  const response = await http.request({ path: '/profile', method: 'GET' });
  if (response.status < 200 || response.status >= 300) return { firstName: null, townId: null };
  const user = unwrapDataObject(response.body) ?? {};
  const sub = user.municipalSubscription as { townId?: unknown } | null | undefined;
  const townId =
    (typeof user.municipalTownId === 'string' && user.municipalTownId) ||
    (typeof sub?.townId === 'string' && sub.townId) ||
    null;
  return { firstName: typeof user.firstName === 'string' ? user.firstName : null, townId };
}

export function TownBinScannerScreen({ guest = false }: { guest?: boolean }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { http, navigation, camera, kv, location, analytics } = usePorts();
  const developer = useDeveloperMode();
  const viewfinder = useRef<CameraViewfinderHandle>(null);
  const run = useRef(0);

  const [phase, setPhase] = useState<Phase>('capture');
  const [step, setStep] = useState<'upload' | 'look'>('upload');
  const [preview, setPreview] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [items, setItems] = useState<IdentifiedItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [usedUp, setUsedUp] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [removing, setRemoving] = useState<IdentifiedItem | null>(null);
  const [addingAt, setAddingAt] = useState<{ x: number; y: number } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);

  const profileQuery = useQuery({
    queryKey: ['town', 'scanner-profile'],
    queryFn: () => fetchScannerProfile(http),
    enabled: !guest,
  });
  const townId = guest ? null : (profileQuery.data?.townId ?? null);
  const townQuery = useQuery({
    queryKey: myTownQueryKey(townId),
    queryFn: () => fetchMyTown(http, townId, () => location.getCurrentPosition()),
    enabled: guest || profileQuery.isSuccess,
  });
  const town = townQuery.data ?? null;
  const firstName = profileQuery.data?.firstName || 'there';

  useEffect(() => {
    let cancelled = false;
    void kv
      .get<SavedResults>(RESULTS_KEY)
      .then((saved) => {
        if (cancelled || !saved || Date.now() - saved.savedAt >= RESULTS_FOR_MS) return;
        setPhotoUrl(saved.photoUrl);
        setItems(saved.items);
        setPhase('results');
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setRestored(true);
      });
    return () => {
      cancelled = true;
    };
  }, [kv]);

  useEffect(() => {
    if (!restored) return;
    if (phase === 'results' && photoUrl) {
      void kv.set(RESULTS_KEY, { photoUrl, items, savedAt: Date.now() }).catch(() => undefined);
    } else {
      void kv.remove(RESULTS_KEY).catch(() => undefined);
    }
  }, [restored, phase, photoUrl, items, kv]);

  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(null), 3500);
    return () => clearTimeout(timer);
  }, [note]);

  const ask = (question: string) => {
    if (town) askDivaWith(question, townContext(town));
    else askDivaWith(question);
    navigation.navigate(guest ? '/guest/ai' : '/ai');
  };

  async function identifyPhoto(photo: PreparedPhoto) {
    const mine = ++run.current;
    setPreview(photo.uri);
    setPhase('working');
    setStep('upload');
    setError(null);
    setUsedUp(false);
    try {
      const session = await createSnapSession(http, guest);
      const url = await uploadCartPhoto(http, session.upload, photo);
      if (mine !== run.current) return;
      setStep('look');
      const found = await identify(http, session, url);
      if (mine !== run.current) return;
      if (found.length === 0) throw new Error("We couldn't find anything on this photo. Try another angle.");
      setPhotoUrl(url);
      setItems(found);
      analytics.track('town_scan', { items: found.length });
      setPhase('results');
    } catch (err) {
      if (mine !== run.current) return;
      setError(readHttpErrorMessage(err, 'Something went wrong. Try again.'));
      setUsedUp(isAllowanceUsedUp(err));
      setPhase('error');
    }
  }

  async function shoot() {
    const photo = await viewfinder.current?.capture();
    if (photo) {
      void identifyPhoto(photo);
      return;
    }
    const picked = await camera.pickImage();
    if (!picked) return;
    const prepared = await preparePhoto(picked.uri, picked.width, picked.height);
    if (prepared) void identifyPhoto(prepared);
  }

  function retake() {
    run.current += 1;
    setItems([]);
    setPhotoUrl(null);
    setPreview(null);
    setError(null);
    setPhase('capture');
  }

  async function addAt(point: { x: number; y: number }) {
    if (!photoUrl || addingAt) return;
    const crop = tapCrop(photoUrl, point);
    if (!crop) {
      setNote("This photo can't be searched by tapping. Take it again.");
      return;
    }
    setAddingAt(point);
    try {
      const session = await createSnapSession(http, guest);
      const found = nearestInCrop(await identify(http, session, crop.url), crop);
      if (!found) {
        setNote('Nothing found there. Tap right on the item.');
        return;
      }
      setItems((list) => [...list, { ...found, tag: Math.max(0, ...list.map((i) => i.tag)) + 1 }]);
    } catch (err) {
      if (isAllowanceUsedUp(err)) setUsedUp(true);
      setNote(readHttpErrorMessage(err, "Couldn't add that. Try again."));
    } finally {
      setAddingAt(null);
    }
  }

  const groups = town ? sortIntoBins(items, town.bins) : [];
  const colorOf = new Map<number, string>();
  for (const g of groups) for (const i of g.items) colorOf.set(i.tag, g.bin?.color ?? '#B7E534');

  const otherWays = (group: SortedBin<IdentifiedItem>) => {
    const names = group.items.map((i) => i.label.toLowerCase()).join(', ');
    ask(
      group.bin
        ? `Before these go in the ${group.bin.name}, are there better ways to divert them: ${names}?`
        : `${town?.name ?? 'My town'}'s bins don't take these. How else can I divert them: ${names}?`,
    );
  };

  const clarity = (text: string) => {
    const named =
      phase === 'results' && items.length
        ? `${text} (On my photo: ${items.map((i) => `${i.tag}. ${i.label}`).join('; ')}.)`
        : text;
    ask(named);
  };

  const shown = photoUrl ?? preview;
  const title = town ? `${town.name} Bin manager` : 'Bin manager';

  return (
    <KeyboardAvoider style={{ flex: 1 }}>
      <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
        <GroceryAppHeader
          title="Your Diversion assistant"
          right={
            guest || !developer.on ? undefined : (
              <GroceryHeaderLink label="History" onPress={() => navigation.navigate('/snapdivert/history')} />
            )
          }
        />
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 + insets.bottom, flexGrow: 1 }}
        >
          <View style={{ marginTop: 4, alignItems: 'center' }}>
            {town ? <TownSeal town={town} size={phase === 'results' ? 40 : 52} /> : null}
            <Text testID="town-scanner-title" style={{ marginTop: 8, fontSize: 17, fontFamily: theme.font.bold, color: '#1F5D20' }}>
              {title}
            </Text>
            {phase !== 'results' ? (
              <>
                <Text
                  style={{
                    marginTop: 8,
                    maxWidth: 300,
                    textAlign: 'center',
                    fontSize: 26,
                    lineHeight: 31,
                    fontFamily: theme.font.bold,
                    color: '#010B02',
                  }}
                >
                  {`Hi ${firstName}, what are you trashing?`}
                </Text>
                <Text
                  style={{
                    marginTop: 8,
                    maxWidth: 260,
                    textAlign: 'center',
                    fontSize: 12,
                    lineHeight: 15,
                    color: 'rgba(30,13,42,0.7)',
                  }}
                >
                  Take a clean photo that shows all the items you are trashing.
                </Text>
              </>
            ) : null}
          </View>

          {!town && !townQuery.isPending ? (
            <View style={{ marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Text style={{ fontSize: 13, color: 'rgba(30,13,42,0.7)' }}>No town has set up its bins near you yet. </Text>
              <Pressable onPress={() => navigation.navigate(guest ? '/guest/where' : '/where')}>
                <Text style={{ fontSize: 13, color: '#1F5D20', textDecorationLine: 'underline' }}>
                  Find drop-offs on the map
                </Text>
              </Pressable>
            </View>
          ) : null}

          <View
            testID="town-scan-frame"
            style={{
              marginTop: 16,
              overflow: 'hidden',
              borderRadius: 28,
              borderWidth: 10,
              borderColor: '#EFE3DA',
              backgroundColor: '#0F172A',
              ...(phase === 'results' ? { height: 300 } : { minHeight: 360, flex: 1 }),
            }}
          >
            {shown ? (
              <TaggedPhoto
                src={shown}
                items={
                  phase === 'results'
                    ? items.map((i) => ({ tag: i.tag, box: i.box, color: colorOf.get(i.tag) }))
                    : []
                }
                onTagTap={phase === 'results' ? (tag) => setRemoving(items.find((i) => i.tag === tag) ?? null) : undefined}
                onPhotoTap={phase === 'results' ? (point) => void addAt(point) : undefined}
                pendingPoint={addingAt}
              />
            ) : (
              <CameraViewfinder ref={viewfinder} active={phase === 'capture'} onUnavailable={() => setCameraOff(true)} />
            )}

            {phase === 'capture' ? (
              <View style={{ position: 'absolute', left: 0, right: 0, bottom: 12, zIndex: 10, alignItems: 'center', gap: 6 }}>
                <Pressable
                  testID="town-shutter"
                  accessibilityLabel="Take photo"
                  onPress={() => void shoot()}
                  style={{
                    width: 51,
                    height: 51,
                    borderRadius: 26,
                    backgroundColor: '#E53935',
                    borderWidth: 3,
                    borderColor: 'rgba(229,57,53,0.25)',
                  }}
                />
                <Text
                  style={{
                    borderRadius: 999,
                    backgroundColor: 'rgba(255,255,255,0.75)',
                    paddingHorizontal: 10,
                    fontSize: 13,
                    lineHeight: 17,
                    color: '#1A1A2E',
                    overflow: 'hidden',
                  }}
                >
                  {cameraOff ? 'Tap the shutter to pick a photo' : "Take a photo of what you're trashing"}
                </Text>
              </View>
            ) : null}

            {phase === 'working' ? (
              <View
                accessibilityRole="progressbar"
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: 0,
                  right: 0,
                  zIndex: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 12,
                  backgroundColor: 'rgba(0,0,0,0.35)',
                }}
              >
                <ActivityIndicator size="large" color="#D1FF52" />
                <Text style={{ fontSize: 14, fontFamily: theme.font.medium, color: '#ffffff' }}>
                  {step === 'upload' ? 'Sending your photo…' : `Sorting it into ${town?.name ?? 'your town'}'s bins…`}
                </Text>
                <Pressable onPress={retake}>
                  <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)', textDecorationLine: 'underline' }}>Cancel</Text>
                </Pressable>
              </View>
            ) : null}

            {phase === 'results' ? (
              <>
                <Pressable
                  testID="town-retake"
                  onPress={retake}
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: 12,
                    zIndex: 20,
                    borderRadius: 999,
                    backgroundColor: 'rgba(0,0,0,0.55)',
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                  }}
                >
                  <Text style={{ fontSize: 12, fontFamily: theme.font.semibold, color: '#ffffff' }}>Retake</Text>
                </Pressable>
                <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 8, zIndex: 10, alignItems: 'center' }}>
                  <Text
                    style={{
                      borderRadius: 999,
                      backgroundColor: 'rgba(0,0,0,0.55)',
                      paddingHorizontal: 12,
                      paddingVertical: 4,
                      fontSize: 11.5,
                      color: '#ffffff',
                      overflow: 'hidden',
                      textAlign: 'center',
                    }}
                  >
                    {note ?? (addingAt ? 'Looking there…' : 'Tap a number to remove it, or tap something we missed')}
                  </Text>
                </View>
              </>
            ) : null}

            {phase === 'error' ? (
              <View
                accessibilityRole="alert"
                style={{
                  position: 'absolute',
                  left: 16,
                  right: 16,
                  top: 16,
                  zIndex: 20,
                  borderRadius: 12,
                  backgroundColor: 'rgba(255,255,255,0.95)',
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                }}
              >
                <Text style={{ fontSize: 14, fontFamily: theme.font.semibold, color: '#B42318' }}>
                  {usedUp ? 'Not enough tokens' : "Couldn't finish"}
                </Text>
                <Text style={{ marginTop: 2, fontSize: 13, color: '#475569' }}>{error}</Text>
                <Pressable
                  testID="town-try-again"
                  onPress={retake}
                  style={{
                    marginTop: 12,
                    alignSelf: 'flex-start',
                    borderRadius: 999,
                    backgroundColor: '#1E0D2A',
                    paddingHorizontal: 16,
                    paddingVertical: 6,
                  }}
                >
                  <Text style={{ fontSize: 13, fontFamily: theme.font.semibold, color: '#ffffff' }}>Try again</Text>
                </Pressable>
              </View>
            ) : null}
          </View>

          {phase === 'results' ? (
            <View accessibilityLabel="Where each item goes" style={{ marginTop: 16, gap: 12 }}>
              {groups.map((group) => (
                <BinCard
                  key={group.bin?._id ?? 'none'}
                  group={group}
                  bins={town?.bins ?? []}
                  showInstructions={Boolean(town?.verified)}
                  onOtherWays={() => otherWays(group)}
                />
              ))}
            </View>
          ) : null}
        </ScrollView>

        <ClarityBar onAsk={clarity} />

        {removing ? (
          <BottomSheet open onClose={() => setRemoving(null)} testID="town-remove">
            <View style={{ paddingHorizontal: 4 }}>
              <Text style={{ fontSize: 15, fontFamily: theme.font.bold, color: '#1A1A2E' }}>Remove {removing.label}?</Text>
              <Text style={{ marginTop: 2, fontSize: 13, color: '#64748B' }}>It won&apos;t be saved to your list.</Text>
              <Pressable
                testID="town-remove-confirm"
                onPress={() => {
                  setItems((list) => list.filter((i) => i.tag !== removing.tag));
                  setRemoving(null);
                }}
                style={{ marginTop: 16, borderRadius: 999, backgroundColor: '#D1FF52', paddingVertical: 10, alignItems: 'center' }}
              >
                <Text style={{ fontSize: 14, fontFamily: theme.font.bold, color: '#14361B' }}>Remove it</Text>
              </Pressable>
              <Pressable onPress={() => setRemoving(null)} style={{ marginTop: 8, paddingVertical: 8, alignItems: 'center' }}>
                <Text style={{ fontSize: 13, fontFamily: theme.font.semibold, color: '#64748B' }}>Keep it</Text>
              </Pressable>
            </View>
          </BottomSheet>
        ) : null}
      </View>
    </KeyboardAvoider>
  );
}
