import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Image, Pressable, TextInput, View } from 'react-native';

import { curbsideDirectionsUrl, curbsideMeta, describeCurbside, type CurbsideItem } from '@/core/where';
import { uploadCartPhoto } from '@/features/grocery';
import { identify } from '@/features/snapdivert';
import { usePorts } from '@/shared/hooks/use-ports';
import { useTheme } from '@/shared/theme';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import { preparePhoto, type PreparedPhoto } from '@/shared/ui/CameraViewfinder';
import { CameraGlyph, CheckGlyph, MapPinGlyph, XGlyph } from '@/shared/ui/icons/featherGlyphs';
import { Text } from '@/shared/ui/Text';

import {
  createCurbsidePost,
  createCurbsideSession,
  markCurbsideGone,
  markCurbsideStillThere,
} from '../api/curbside-api';

const ORANGE = '#E8743B';
const INK = '#1C1027';

const errorText = (err: unknown, fallback = 'Something went wrong. Try again.') =>
  err instanceof Error && err.message ? err.message : fallback;

function Pill({
  label,
  onPress,
  disabled,
  background,
  color,
  border,
  icon,
  testID,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  background: string;
  color: string;
  border?: string;
  icon?: ReactNode;
  testID?: string;
}) {
  const theme = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: theme.radius.pill,
        backgroundColor: background,
        borderWidth: border ? 1 : 0,
        borderColor: border,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {icon}
      <Text style={{ fontSize: 13, fontFamily: theme.font.medium, color }}>{label}</Text>
    </Pressable>
  );
}

export function CurbsidePopup({
  item,
  initialNote,
  signedIn,
  onClose,
  onChanged,
  onGone,
  onNeedSignIn,
}: {
  item: CurbsideItem;
  initialNote?: string;
  signedIn: boolean;
  onClose: () => void;
  onChanged: (item: CurbsideItem) => void;
  onGone: (id: string) => void;
  onNeedSignIn: () => void;
}) {
  const theme = useTheme();
  const { http, linking, analytics } = usePorts();
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState(0);
  const [note, setNote] = useState<{ text: string; error: boolean } | null>(
    initialNote ? { text: initialNote, error: false } : null,
  );

  async function act(fn: () => Promise<string>) {
    if (!signedIn) {
      onNeedSignIn();
      return;
    }
    setBusy(true);
    try {
      setNote({ text: await fn(), error: false });
    } catch (err) {
      setNote({ text: errorText(err), error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <View
      testID="curbside-popup"
      style={{
        borderRadius: 28,
        backgroundColor: '#ffffff',
        overflow: 'hidden',
        boxShadow: '0 12px 40px rgba(0,0,0,0.25)',
      }}
    >
      <View style={{ height: 170, backgroundColor: '#e2e8f0' }}>
        {item.photos[photo] ? (
          <Image
            source={{ uri: item.photos[photo] }}
            accessibilityLabel={item.title}
            style={{ width: '100%', height: '100%' }}
            resizeMode="cover"
          />
        ) : null}
        {item.photos.length > 1 ? (
          <View style={{ position: 'absolute', bottom: 8, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
            {item.photos.map((uri, i) => (
              <Pressable
                key={uri}
                accessibilityLabel={`Photo ${i + 1}`}
                hitSlop={6}
                onPress={() => setPhoto(i)}
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: i === photo ? '#ffffff' : 'rgba(255,255,255,0.5)',
                }}
              />
            ))}
          </View>
        ) : null}
        <Pressable
          testID="curbside-close"
          accessibilityLabel="Close"
          onPress={onClose}
          style={{ position: 'absolute', right: 12, top: 12, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.5)', padding: 6 }}
        >
          <XGlyph color="#ffffff" size={16} />
        </Pressable>
        <View style={{ position: 'absolute', left: 12, top: 12, borderRadius: 999, backgroundColor: ORANGE, paddingHorizontal: 10, paddingVertical: 2 }}>
          <Text style={{ fontSize: 12, fontFamily: theme.font.semibold, color: '#ffffff' }}>Curbside · free</Text>
        </View>
      </View>
      <View style={{ padding: 16 }}>
        <Text style={{ fontSize: 18, lineHeight: 22, fontFamily: theme.font.semibold, color: '#010B02' }}>{item.title}</Text>
        <Text testID="curbside-meta" style={{ marginTop: 2, fontSize: 12, color: 'rgba(30,13,42,0.6)' }}>
          {curbsideMeta(item)}
        </Text>
        {item.description ? (
          <Text style={{ marginTop: 8, fontSize: 14, lineHeight: 19, color: 'rgba(30,13,42,0.85)' }}>{item.description}</Text>
        ) : null}
        <View style={{ marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Pill
            testID="curbside-still-there"
            label="Still there"
            disabled={busy}
            background="#D3FD5D"
            color="#010B02"
            icon={<CheckGlyph color="#010B02" size={16} />}
            onPress={() =>
              void act(async () => {
                onChanged(await markCurbsideStillThere(http, item.id));
                return 'Thanks, it stays on the map another 7 days.';
              })
            }
          />
          <Pill
            testID="curbside-gone"
            label="Not there anymore"
            disabled={busy}
            background={INK}
            color="#ffffff"
            onPress={() =>
              void act(async () => {
                await markCurbsideGone(http, item.id);
                analytics.track('curbside_gone', { id: item.id });
                onGone(item.id);
                return 'Taken off the map. Thanks!';
              })
            }
          />
          <Pill
            testID="curbside-directions"
            label="Directions"
            background="#ffffff"
            color="#010B02"
            border="rgba(0,0,0,0.1)"
            icon={<MapPinGlyph color="#010B02" size={16} />}
            onPress={() => {
              analytics.track('curbside_directions', { id: item.id });
              void linking.openUrl(curbsideDirectionsUrl(item));
            }}
          />
        </View>
        {note ? (
          <Text
            testID="curbside-note"
            style={{ marginTop: 10, fontSize: 13, color: note.error ? '#AC0056' : '#1F5D20' }}
          >
            {note.text}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

type Step = 'photos' | 'describing' | 'edit' | 'posting';

export function CurbsidePostSheet({
  open,
  onClose,
  onPosted,
}: {
  open: boolean;
  onClose: () => void;
  onPosted: (item: CurbsideItem, note: string) => void;
}) {
  const theme = useTheme();
  const { http, camera, location, analytics } = usePorts();
  const [where, setWhere] = useState<{ latitude: number; longitude: number } | null>(null);
  const [whereError, setWhereError] = useState<string | null>(null);
  const [photos, setPhotos] = useState<PreparedPhoto[]>([]);
  const [urls, setUrls] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [material, setMaterial] = useState<string | null>(null);
  const [step, setStep] = useState<Step>('photos');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let live = true;
    void (async () => {
      const allowed = await location.requestPermission().catch(() => false);
      const position = allowed ? await location.getCurrentPosition().catch(() => null) : null;
      if (!live) return;
      if (position) {
        setWhere(position);
        setWhereError(null);
      } else {
        setWhereError('Turn on location to post: the pin goes where you are.');
      }
    })();
    return () => {
      live = false;
    };
  }, [open, location]);

  function reset() {
    setPhotos([]);
    setUrls([]);
    setTitle('');
    setDescription('');
    setMaterial(null);
    setStep('photos');
    setError(null);
  }

  function close() {
    reset();
    onClose();
  }

  async function addPhoto(source: 'camera' | 'library') {
    setError(null);
    if (source === 'camera' && !(await camera.requestPermission())) {
      setError('Allow the camera to take a photo, or pick one instead.');
      return;
    }
    const picked = source === 'camera' ? await camera.takePhoto() : await camera.pickImage();
    if (!picked) return;
    const prepared = await preparePhoto(picked.uri, picked.width, picked.height);
    if (prepared) setPhotos((list) => [...list, prepared].slice(0, 2));
  }

  async function describe() {
    if (photos.length === 0) return;
    setStep('describing');
    setError(null);
    try {
      const session = await createCurbsideSession(http);
      const uploaded = await Promise.all(photos.map((p) => uploadCartPhoto(http, session.upload, p)));
      setUrls(uploaded);
      let words = { title: '', description: '', material: null as string | null };
      try {
        words = describeCurbside(await identify(http, session, uploaded[0]!));
      } catch {
        words = { title: '', description: '', material: null };
      }
      setTitle(words.title);
      setDescription(words.description);
      setMaterial(words.material);
      setStep('edit');
    } catch (err) {
      setError(errorText(err, "Couldn't upload the photos. Try again."));
      setStep('photos');
    }
  }

  async function post() {
    if (!where || !title.trim()) return;
    setStep('posting');
    setError(null);
    try {
      const item = await createCurbsidePost(http, {
        title: title.trim(),
        description: description.trim(),
        photos: urls,
        latitude: where.latitude,
        longitude: where.longitude,
        material,
      });
      analytics.track('curbside_post', { id: item.id });
      reset();
      onPosted(item, 'Posted. It fades after 3 days without an update and leaves after 7.');
    } catch (err) {
      setError(errorText(err));
      setStep('edit');
    }
  }

  const field = {
    marginTop: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: '#010B02',
  } as const;

  return (
    <BottomSheet open={open} onClose={close} testID="curbside-post">
      <View style={{ paddingHorizontal: 4, paddingTop: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontSize: 20, fontFamily: theme.font.semibold, color: '#010B02' }}>Post to Curbside</Text>
          <Pressable accessibilityLabel="Close" onPress={close} hitSlop={8} style={{ padding: 6 }}>
            <XGlyph color="#010B02" size={20} />
          </Pressable>
        </View>
        <Text style={{ marginTop: 4, fontSize: 13, color: 'rgba(30,13,42,0.7)' }}>
          Left something on the curb? One or two photos, and AI writes the post for you.
        </Text>
        {whereError ? (
          <Text
            testID="curbside-where-error"
            style={{ marginTop: 12, borderRadius: 12, backgroundColor: '#FDECEC', paddingHorizontal: 12, paddingVertical: 8, fontSize: 13, color: '#AC0056', overflow: 'hidden' }}
          >
            {whereError}
          </Text>
        ) : null}
        <View style={{ marginTop: 16, flexDirection: 'row', gap: 12 }}>
          {photos.map((p, i) => (
            <View key={p.uri} style={{ width: 96, height: 96, borderRadius: 16, overflow: 'hidden', backgroundColor: '#f1f5f9' }}>
              <Image source={{ uri: p.uri }} accessibilityLabel={`Photo ${i + 1}`} style={{ width: '100%', height: '100%' }} />
              {step === 'photos' ? (
                <Pressable
                  accessibilityLabel="Remove photo"
                  onPress={() => setPhotos((list) => list.filter((_, j) => j !== i))}
                  style={{ position: 'absolute', right: 4, top: 4, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.55)', padding: 4 }}
                >
                  <XGlyph color="#ffffff" size={12} />
                </Pressable>
              ) : null}
            </View>
          ))}
          {photos.length < 2 && step === 'photos' ? (
            <View style={{ gap: 6 }}>
              <Pressable
                testID="curbside-add-photo"
                onPress={() => void addPhoto('camera')}
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 16,
                  borderWidth: 2,
                  borderStyle: 'dashed',
                  borderColor: 'rgba(232,116,59,0.6)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                }}
              >
                <CameraGlyph color={ORANGE} size={24} />
                <Text style={{ fontSize: 12, color: 'rgba(30,13,42,0.7)' }}>
                  {photos.length === 0 ? 'Add photo' : 'Add another'}
                </Text>
              </Pressable>
              <Pressable testID="curbside-pick-photo" onPress={() => void addPhoto('library')} hitSlop={6}>
                <Text style={{ fontSize: 12, color: ORANGE, textAlign: 'center', fontFamily: theme.font.medium }}>
                  From photos
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
        {step === 'edit' || step === 'posting' ? (
          <View style={{ marginTop: 16, gap: 12 }}>
            <View>
              <Text style={{ fontSize: 12, fontFamily: theme.font.medium, color: 'rgba(30,13,42,0.7)' }}>Title</Text>
              <TextInput
                testID="curbside-title"
                value={title}
                onChangeText={setTitle}
                maxLength={80}
                placeholder="What is it?"
                placeholderTextColor="#94a3b8"
                style={{ ...field, fontSize: 15 }}
              />
            </View>
            <View>
              <Text style={{ fontSize: 12, fontFamily: theme.font.medium, color: 'rgba(30,13,42,0.7)' }}>Description</Text>
              <TextInput
                testID="curbside-description"
                value={description}
                onChangeText={setDescription}
                maxLength={500}
                multiline
                numberOfLines={3}
                style={{ ...field, fontSize: 14, minHeight: 72, textAlignVertical: 'top' }}
              />
            </View>
          </View>
        ) : null}
        {error ? (
          <Text testID="curbside-post-error" style={{ marginTop: 12, fontSize: 13, color: '#AC0056' }}>
            {error}
          </Text>
        ) : null}
        <View style={{ marginTop: 20 }}>
          {step === 'photos' || step === 'describing' ? (
            <Pressable
              testID="curbside-next"
              disabled={photos.length === 0 || step === 'describing' || !where}
              onPress={() => void describe()}
              style={{
                borderRadius: theme.radius.pill,
                backgroundColor: INK,
                paddingVertical: 12,
                alignItems: 'center',
                flexDirection: 'row',
                justifyContent: 'center',
                gap: 8,
                opacity: photos.length === 0 || step === 'describing' || !where ? 0.4 : 1,
              }}
            >
              {step === 'describing' ? <ActivityIndicator color="#ffffff" size="small" /> : null}
              <Text style={{ fontSize: 15, fontFamily: theme.font.medium, color: '#ffffff' }}>
                {step === 'describing' ? 'Writing your post…' : 'Next'}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              testID="curbside-submit"
              disabled={!title.trim() || step === 'posting' || !where}
              onPress={() => void post()}
              style={{
                borderRadius: theme.radius.pill,
                backgroundColor: ORANGE,
                paddingVertical: 12,
                alignItems: 'center',
                opacity: !title.trim() || step === 'posting' || !where ? 0.4 : 1,
              }}
            >
              <Text style={{ fontSize: 15, fontFamily: theme.font.semibold, color: '#ffffff' }}>
                {step === 'posting' ? 'Posting…' : 'Post to the map'}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </BottomSheet>
  );
}

export function CurbsidePin({ item, selected }: { item: CurbsideItem; selected: boolean }) {
  return (
    <View
      testID={`curbside-pin-${item.id}`}
      style={{ alignItems: 'center', opacity: item.faded ? 0.45 : 1, transform: [{ scale: selected ? 1.1 : 1 }] }}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          borderWidth: 3,
          borderColor: ORANGE,
          backgroundColor: '#ffffff',
          overflow: 'hidden',
          boxShadow: '0 3px 10px rgba(0,0,0,0.3)',
        }}
      >
        {item.photos[0] ? (
          <Image source={{ uri: item.photos[0] }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        ) : null}
      </View>
      <View
        style={{
          marginTop: -2,
          width: 0,
          height: 0,
          borderLeftWidth: 6,
          borderRightWidth: 6,
          borderTopWidth: 8,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderTopColor: ORANGE,
        }}
      />
    </View>
  );
}
