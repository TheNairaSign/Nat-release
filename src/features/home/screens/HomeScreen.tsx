import { useEffect, useState } from 'react';
import { Dimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { buildFoodCardOpening, type GroceryItem } from '@/core/grocery';
import { aiHref, impactMeter, whereHref } from '@/core/home';
import {
  DROPOFF_SUCCESS_KEY,
  type DropoffSuccessPayload,
} from '@/core/dropoff';
import { disposeChipsOrFallback } from '@/core/materials';
import {
  DEVICE_BIN_TIPS_KEY,
  hasTip,
  parseBinTips,
  toggledTips,
  townContext,
  type SavedBinTip,
} from '@/core/town';
import { isCoveredPosition } from '@/core/where';
import { askDivaWith, openDivaWith } from '@/features/ai';
import { friendsKeys, shareWithFriends, withdrawShare } from '@/features/friends';
import { UndoBar } from '@/features/grocery';
import {
  fetchActiveGroceries,
  fetchDisposeChips,
  fetchEventsThisWeek,
  fetchHomeProfile,
  fetchPublicTowns,
  homeEventsQueryKey,
  homeGroceriesQueryKey,
  homeMaterialsQueryKey,
  homeProfileQueryKey,
  publicTownsQueryKey,
  requestHomeOtp,
  type HomeProfile,
} from '../api/home-api';
import { AskDivaBox } from '../ui/AskDivaBox';
import { DropoffSuccessModal } from '../ui/DropoffSuccessModal';
import { HomeAppsPanel } from '../ui/HomeAppsPanel';
import { HomeActionCards } from '../ui/HomeActionCards';
import { HomeMeter } from '../ui/HomeMeter';
import { HomeNoticeBanner } from '../ui/HomeNoticeBanner';
import { SafariBanner } from '../ui/SafariBanner';
import { useQuery, useQueryClient } from '@/shared/api';
import { readHttpErrorMessage } from '@/shared/api/errors';
import { fetchMyTown, myTownQueryKey, saveAccountBinTips } from '@/shared/api/my-town';
import { useDeveloperMode } from '@/shared/hooks/use-developer-mode';
import { usePorts } from '@/shared/hooks/use-ports';
import { useTheme } from '@/shared/theme';
import { ChromeScreen, Text } from '@/shared/ui';

/** Past this long Home shows anyway (web Dashboard LOAD_LIMIT_MS). */
const LOAD_LIMIT_MS = 8000;

/** 47pt from the meter to the cards on the prototype's 852-tall screen; less when shorter. */
const METER_GAP = Math.min(47, Math.max(20, Dimensions.get('window').height * 0.055));

/**
 * Home, from the prototype (HOME – ActionSlide1 – 8, Nov 2) via web Dashboard.tsx: the
 * meter, the two action cards, the waste apps row and "ask Diva". Everything appears
 * together once the profile, materials, groceries and location are in, so nothing
 * shifts as each arrives.
 */
export function HomeScreen({
  guest = false,
  onRequireSignIn,
}: {
  guest?: boolean;
  onRequireSignIn?: () => void;
}) {
  const theme = useTheme();
  const { http, navigation, kv, location, linking, analytics } = usePorts();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const [shared, setShared] = useState<{ ids: string[]; message: string } | null>(null);
  const [shareProblem, setShareProblem] = useState<string | null>(null);

  async function shareGroceries(items: GroceryItem[]) {
    setShareProblem(null);
    try {
      const shares = await Promise.all(items.map((item) => shareWithFriends(http, { groceryItemId: item._id })));
      const ids = shares.flatMap((share) => (share ? [share.id] : []));
      setShared({
        ids,
        message:
          items.length === 1 ? `${items[0]!.name} shared with your friends` : `${items.length} items shared with your friends`,
      });
      void queryClient.invalidateQueries({ queryKey: friendsKeys.mine });
    } catch (error) {
      setShareProblem(readHttpErrorMessage(error, 'Could not share it'));
    }
  }

  async function unshare() {
    const last = shared;
    setShared(null);
    if (!last) return;
    try {
      await Promise.all(last.ids.map((id) => withdrawShare(http, id)));
      void queryClient.invalidateQueries({ queryKey: friendsKeys.mine });
    } catch (error) {
      setShareProblem(readHttpErrorMessage(error, 'Could not stop sharing it'));
    }
  }
  const developer = useDeveloperMode();
  const [selected, setSelected] = useState<string | null>(null);
  const [otpError, setOtpError] = useState('');
  const [success, setSuccess] = useState<DropoffSuccessPayload | null>(null);
  const [gaveUpWaiting, setGaveUpWaiting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setGaveUpWaiting(true), LOAD_LIMIT_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const raw = await kv.get<DropoffSuccessPayload | string>(DROPOFF_SUCCESS_KEY);
      if (!raw || cancelled) return;
      await kv.remove(DROPOFF_SUCCESS_KEY);
      try {
        const parsed =
          typeof raw === 'string' ? (JSON.parse(raw) as DropoffSuccessPayload) : raw;
        if (!cancelled) setSuccess(parsed);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [kv]);

  const profileQuery = useQuery({
    queryKey: homeProfileQueryKey,
    queryFn: () => fetchHomeProfile(http),
    enabled: !guest,
  });
  const materialsQuery = useQuery({
    queryKey: homeMaterialsQueryKey,
    queryFn: () => fetchDisposeChips(http),
  });
  const groceriesQuery = useQuery({
    queryKey: homeGroceriesQueryKey,
    queryFn: () => fetchActiveGroceries(http),
    enabled: !guest,
  });
  // Home never asks for location: it only uses what's already allowed (web
  // fetchWhereCoverage). Null when we don't know where they are.
  const coverageQuery = useQuery({
    queryKey: ['home', 'coverage'],
    queryFn: async () => {
      const here = await location.getCurrentPosition().catch(() => null);
      return here ? (isCoveredPosition(here) ? 'covered' : 'outside') : null;
    },
  });

  const eventsQuery = useQuery({
    queryKey: homeEventsQueryKey,
    queryFn: async () => fetchEventsThisWeek(http, await location.getCurrentPosition().catch(() => null)),
  });

  const profile = profileQuery.data;
  // The town they subscribed to on its map link, by name (Dec 10 meeting).
  const townId = guest ? null : (profile?.townId ?? null);
  const townsQuery = useQuery({
    queryKey: publicTownsQueryKey,
    queryFn: () => fetchPublicTowns(http),
    enabled: Boolean(townId),
  });
  const myTown = townId ? (townsQuery.data ?? []).find((t) => t.id === townId) ?? null : null;
  const binsTownQuery = useQuery({
    queryKey: myTownQueryKey(townId),
    queryFn: () => fetchMyTown(http, townId, () => location.getCurrentPosition()),
    enabled: developer.on && (guest || profileQuery.isSuccess),
  });
  const binsTown = developer.on ? (binsTownQuery.data ?? null) : null;
  const deviceTipsQuery = useQuery({
    queryKey: ['town', 'device-bin-tips'],
    queryFn: async () => parseBinTips(await kv.get<unknown>(DEVICE_BIN_TIPS_KEY)),
    enabled: developer.on && guest,
  });
  const binTips = guest ? (deviceTipsQuery.data ?? []) : (profile?.binTips ?? []);

  async function toggleBinTip(tip: SavedBinTip) {
    const next = toggledTips(binTips, tip);
    if (hasTip(next, tip)) analytics.track('town_tip_saved');
    if (guest) {
      queryClient.setQueryData(['town', 'device-bin-tips'], next);
      await kv.set(DEVICE_BIN_TIPS_KEY, next).catch(() => undefined);
      return;
    }
    const before = queryClient.getQueryData<HomeProfile>(homeProfileQueryKey);
    if (before) queryClient.setQueryData<HomeProfile>(homeProfileQueryKey, { ...before, binTips: next });
    const ok = await saveAccountBinTips(http, next).catch(() => false);
    if (!ok && before) queryClient.setQueryData<HomeProfile>(homeProfileQueryKey, before);
  }
  const chips = disposeChipsOrFallback(materialsQuery.data ?? []);
  const meter = impactMeter(guest ? 0 : (profile?.carbonUnits ?? 0));
  const groceries = guest ? [] : (groceriesQuery.data ?? null);

  const loading =
    materialsQuery.isPending ||
    (!guest && profileQuery.isPending) ||
    groceries === null ||
    coverageQuery.isPending;
  if (loading && !gaveUpWaiting) {
    return (
      <ChromeScreen>
        <View testID="home-skeleton" style={{ alignItems: 'center', paddingTop: 8 }}>
          <View style={{ width: 120, height: 17, borderRadius: 6, backgroundColor: '#EEF2EC' }} />
          <View style={{ marginTop: 4, width: 298, height: 30, borderRadius: 15, backgroundColor: '#EEF2EC' }} />
          <View style={{ marginTop: METER_GAP + 18, width: '92%', height: 230, borderRadius: 39, backgroundColor: '#EEF2EC' }} />
        </View>
      </ChromeScreen>
    );
  }

  /** Signed-out visitors are asked to sign in for what needs an account. */
  function lockOrGo(href: string) {
    if (guest) {
      onRequireSignIn?.();
      return;
    }
    navigation.navigate(href);
  }

  async function onVerify() {
    setOtpError('');
    const ok = await requestHomeOtp(http);
    if (!ok) {
      setOtpError('Failed to send verification code. Please try again.');
      return;
    }
    navigation.navigate('/verify-email');
  }

  const screen = (
    <ChromeScreen>
      <SafariBanner />
      <HomeMeter
        guest={guest}
        meter={meter}
        onImpact={() => navigation.navigate('/impact')}
        onOpenUrl={(url) => void linking.openUrl(url)}
      />
      <View style={{ height: METER_GAP }} />
      <HomeActionCards
        guest={guest}
        materialsLoading={materialsQuery.isPending}
        materials={chips}
        selectedMaterial={selected}
        onSelectMaterial={(item) => setSelected((current) => (current === item ? null : item))}
        groceries={groceries}
        outsideCoverage={coverageQuery.data === 'outside'}
        // Guests have a few free questions in the chat before it asks them to sign up.
        onAskHowTo={(question) => navigation.navigate(guest ? `/guest${aiHref(question)}` : aiHref(question))}
        onFindWhere={(material) => navigation.navigate(whereHref(guest, material))}
        onShareGroceries={developer.on && !guest ? (items) => void shareGroceries(items) : undefined}
        onAskAboutGroceries={(items) => {
          // DiVA opens with the choices for the picked food.
          openDivaWith(buildFoodCardOpening(items));
          navigation.navigate('/ai');
        }}
        town={developer.on ? null : myTown}
        binsTown={binsTown}
        binTips={binTips}
        onToggleBinTip={(tip) => void toggleBinTip(tip)}
        onAskTown={(town, question) => {
          analytics.track('town_ask');
          askDivaWith(question, townContext(town));
          navigation.navigate(guest ? '/guest/ai' : '/ai');
        }}
        onSnapTown={() => {
          analytics.track('town_snap');
          navigation.navigate(guest ? '/guest/town-bins' : '/town-bins');
        }}
        onOpenTownBin={(town, binId) => analytics.track('town_bin_open', { binId, townId: town.id })}
        // Where narrowed to the town's own places and events.
        onOpenTown={(town) => navigation.navigate(`/where?organization=${encodeURIComponent(town.name)}`)}
        // Guests can scan too; the scanner asks them to sign up afterwards.
        onStartScanning={() => navigation.navigate(guest ? '/guest/ai/grocery' : '/ai/grocery')}
      />
      <HomeAppsPanel
        groceries={groceries}
        eventsThisWeek={eventsQuery.data ?? 0}
        showSnapDivert={developer.on}
        showSocial={developer.on}
        onTile={(tile) => analytics.track('home_tile', { tile })}
        onGrocery={() =>
          guest
            ? navigation.navigate('/guest/ai/grocery')
            : groceries && groceries.length > 0
              ? navigation.navigate('/grocery/history')
              : navigation.navigate('/ai/grocery')
        }
        onSnapDivert={() => navigation.navigate(guest ? '/guest/snapdivert' : '/snapdivert')}
        onEvents={() => navigation.navigate(guest ? '/guest/where?focus=events' : '/campaigns')}
        onSocial={() => lockOrGo('/friends')}
        onWhere={() => navigation.navigate(guest ? '/guest/where' : '/where')}
      >
        <AskDivaBox
          inPanel
          onAsk={(question) => {
            const href = aiHref(question || undefined);
            navigation.navigate(guest ? `/guest${href}` : href);
          }}
        />
      </HomeAppsPanel>
      {!guest && profile?.ready && !profile.isEmailVerified ? (
        <HomeNoticeBanner
          title="Verify your email"
          body="Please verify your email to unlock all features."
          action="Verify Email Now →"
          onPress={() => {
            void onVerify();
          }}
        />
      ) : null}
      {otpError ? (
        <Text variant="small" style={{ color: theme.color.danger, marginTop: 8 }}>
          {otpError}
        </Text>
      ) : null}
      {!guest && profile?.ready && !profile.phoneNumber ? (
        <HomeNoticeBanner
          title="Complete your profile"
          body="Update your phone number to get notified about your pickups."
          action="Update Phone Number →"
          onPress={() => navigation.navigate('/profile/update-profile')}
        />
      ) : null}
      {shareProblem ? (
        <Text variant="small" style={{ color: theme.color.danger, marginTop: 8 }}>
          {shareProblem}
        </Text>
      ) : null}
      <DropoffSuccessModal payload={success} onClose={() => setSuccess(null)} />
    </ChromeScreen>
  );
  return (
    <View style={{ flex: 1 }}>
      {screen}
      {shared ? (
        <UndoBar
          bottom={theme.layout.tabBarReserve + insets.bottom}
          message={shared.message}
          onUndo={() => void unshare()}
          onDismiss={() => setShared(null)}
          action={{ label: 'See Friends', onPress: () => navigation.navigate('/friends') }}
        />
      ) : null}
    </View>
  );
}
