import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  buildDivertContext,
  buildDivertQuestion,
  daysUntil,
  recycleHref,
  type GroceryItem,
  type GroceryItemStatus,
  type GroceryScan,
} from '@/core/grocery';
import { askDivaWith, openChatSection, RecipeCard } from '@/features/ai';
import { friendsKeys, shareWithFriends, withdrawShare } from '@/features/friends';
import { useQuery, useQueryClient } from '@/shared/api';
import { readHttpErrorMessage } from '@/shared/api/errors';
import { useDeveloperMode } from '@/shared/hooks/use-developer-mode';
import { usePorts } from '@/shared/hooks/use-ports';
import { useTheme } from '@/shared/theme';
import { Text } from '@/shared/ui';

import {
  groceryKeys,
  listScans,
  rejoinItems,
  settleItems,
  updateItem,
  wasteStats,
} from '../api/grocery-api';
import { useGroceryRecipes } from '../api/use-grocery-recipes';
import { GroceryAppHeader, GroceryNewScan } from '../ui/GroceryAppHeader';
import {
  ExpiryDatePicker,
  ItemActionsSheet,
  SettleCountSheet,
  UndoBar,
  type SettleStatus,
} from '../ui/GrocerySheets';
import { HistoryItemRow } from '../ui/HistoryItemRow';
import { LastThirtyDaysCard } from '../ui/LastThirtyDaysCard';
import { MakeRecipeSheet, type SavedRecipe } from '../ui/MakeRecipeSheet';

/** "Today", "Yesterday", or a plain date: how people refer to a past shop. */
export function scanDate(iso: string, today = new Date()): string {
  // A scan is a moment, not a date: compare local calendar days, or a shop just after
  // midnight in a timezone east of UTC reads "Yesterday".
  const at = new Date(iso);
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(today) - startOf(at)) / 86_400_000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: new Date(iso).getFullYear() === today.getFullYear() ? undefined : 'numeric',
  });
}

/** "4 items", or "5 items · 4 groups" when duplicates were combined. */
export function scanCount(scan: GroceryScan): string {
  const groups = scan.items.length;
  const items = scan.items.reduce((sum, item) => sum + (item.quantity ?? 1), 0);
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  return items === groups ? plural(items, 'item') : `${plural(items, 'item')} · ${plural(groups, 'group')}`;
}

type Undo = { item: GroceryItem; status: GroceryItemStatus; count: number; split?: GroceryItem };
type HistoryView = 'expiring' | 'history' | 'recipes';

/**
 * The Grocery Manager's list (prototype Flow 3, "Current list"; web GroceryHistory.tsx):
 * the last 30 days' summary, "Make a recipe", then Expiring (everything still to use,
 * soonest first), History (by shop) or Recipes (every recipe made). Swipe a card to
 * settle it, with Undo; tap it for the rest. Recipes are a tab of their own and DiVA is
 * a tap away elsewhere, so there's no DiVA bar here (web, Nov 18).
 */
export function GroceryHistoryScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { http, navigation, location } = usePorts();
  const queryClient = useQueryClient();
  const [view, setView] = useState<HistoryView>('expiring');
  const { recipes, loading: recipesLoading, add: addRecipe } = useGroceryRecipes();
  const [makingRecipe, setMakingRecipe] = useState(false);
  /** The recipe just made here, lit up for a moment in Recipes. */
  const [freshRecipeId, setFreshRecipeId] = useState<string | null>(null);
  const [acting, setActing] = useState<GroceryItem | null>(null);
  const [picking, setPicking] = useState<GroceryItem | null>(null);
  const [counting, setCounting] = useState<{ item: GroceryItem; status: SettleStatus } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [undo, setUndo] = useState<Undo | null>(null);
  // Developer mode: food can go to friends before it expires (Nov 25 meeting).
  const developer = useDeveloperMode();
  const [shared, setShared] = useState<{ id: string; name: string } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  // The list and the 30-day summary arrive together, so the page lands in one piece.
  const scansQuery = useQuery({ queryKey: groceryKeys.scans, queryFn: () => listScans(http) });
  const statsQuery = useQuery({
    queryKey: groceryKeys.stats('month'),
    // The summary is a bonus; the list matters more.
    queryFn: () => wasteStats(http, 'month').catch(() => null),
  });
  const loading = scansQuery.isPending || statsQuery.isPending;
  const scans = useMemo(() => scansQuery.data ?? [], [scansQuery.data]);
  const stats = statsQuery.data ?? null;

  const setScans = (update: (prev: GroceryScan[]) => GroceryScan[]) =>
    queryClient.setQueryData<GroceryScan[]>(groceryKeys.scans, (prev) => update(prev ?? []));
  /** Replace one item wherever it sits, so the page doesn't reload. */
  const patchItem = (id: string, changes: Partial<GroceryItem>) =>
    setScans((prev) =>
      prev.map((scan) => ({
        ...scan,
        items: scan.items.map((item) => (item._id === id ? { ...item, ...changes } : item)),
      })),
    );
  const refreshStats = () =>
    void queryClient.invalidateQueries({ queryKey: groceryKeys.stats('month') });
  const fail = (error: unknown, fallback: string) => setProblem(readHttpErrorMessage(error, fallback));

  async function shareItem(item: GroceryItem) {
    setActing(null);
    try {
      const share = await shareWithFriends(http, { groceryItemId: item._id });
      if (share) setShared({ id: share.id, name: item.name });
      void queryClient.invalidateQueries({ queryKey: friendsKeys.mine });
    } catch (error) {
      fail(error, 'Could not share it');
    }
  }

  async function unshare() {
    const last = shared;
    setShared(null);
    if (!last) return;
    try {
      await withdrawShare(http, last.id);
      void queryClient.invalidateQueries({ queryKey: friendsKeys.mine });
    } catch (error) {
      fail(error, 'Could not stop sharing it');
    }
  }

  const expiring = useMemo(
    () =>
      scans
        .flatMap((scan) => scan.items)
        // Past their date and unanswered too: they ask "eaten or thrown away?" here (web).
        .filter((item) => !item.status || item.status === 'active' || item.status === 'expired')
        .sort(
          (a, b) =>
            new Date(a.expiresOn).getTime() - new Date(b.expiresOn).getTime() || a.tag - b.tag,
        ),
    [scans],
  );

  async function toggleReminder(item: GroceryItem) {
    const next = item.remindersEnabled === false;
    patchItem(item._id, { remindersEnabled: next }); // animate first, save after
    try {
      await updateItem(http, item._id, { remindersEnabled: next });
    } catch (error) {
      patchItem(item._id, { remindersEnabled: !next });
      fail(error, 'Could not change reminders');
    }
  }

  async function saveDate(date: string) {
    if (!picking) return;
    setBusyId(picking._id);
    try {
      // A later date for one waiting for "eaten or thrown away?" puts it back in the list.
      const reopen = picking.status === 'expired' && daysUntil(date) >= 0;
      patchItem(
        picking._id,
        await updateItem(http, picking._id, {
          expiresOn: date,
          ...(reopen ? { status: 'active' as const } : {}),
        }),
      );
      setPicking(null);
    } catch (error) {
      fail(error, 'Could not save that date');
    } finally {
      setBusyId(null);
    }
  }

  /** A swipe settles straight away (no confirmation, Undo instead). */
  async function settle(item: GroceryItem, status: SettleStatus, count = item.quantity ?? 1) {
    const quantity = item.quantity ?? 1;
    if (count < quantity) {
      // Some of a combined row: the rest stay, so wait for the server's split.
      try {
        const { remaining, settled } = await settleItems(http, item._id, status, count);
        setScans((prev) =>
          prev.map((scan) =>
            scan.cartId !== item.cartId
              ? scan
              : {
                  ...scan,
                  items: [
                    ...scan.items.map((i) => (i._id === item._id && remaining ? remaining : i)),
                    settled,
                  ],
                },
          ),
        );
        setUndo({ item, status, count, split: settled });
        refreshStats();
      } catch (error) {
        fail(error, 'Could not update that item');
      }
      return;
    }
    patchItem(item._id, { status, settledAt: new Date().toISOString() });
    setUndo({ item, status, count });
    try {
      patchItem(item._id, await updateItem(http, item._id, { status }));
      refreshStats();
    } catch (error) {
      patchItem(item._id, item);
      setUndo(null);
      fail(error, 'Could not update that item');
    }
  }

  /** Straight away for one item, "how many?" for several. */
  const startSettle = (item: GroceryItem, status: SettleStatus) => {
    if ((item.quantity ?? 1) > 1) setCounting({ item, status });
    else void settle(item, status);
  };

  async function undoSettle() {
    if (!undo) return;
    const { item, split } = undo;
    setUndo(null);
    if (split) {
      try {
        const restored = await rejoinItems(http, split._id);
        setScans((prev) =>
          prev.map((scan) => ({
            ...scan,
            items: scan.items
              .filter((i) => i._id !== split._id)
              .map((i) => (i._id === restored._id ? restored : i)),
          })),
        );
        refreshStats();
      } catch (error) {
        fail(error, 'Could not undo that');
      }
      return;
    }
    // Back to how it was: in the list, or still waiting for "eaten or thrown away?".
    const before = item.status === 'expired' ? 'expired' : 'active';
    patchItem(item._id, { status: before, settledAt: item.settledAt ?? null });
    try {
      patchItem(item._id, await updateItem(http, item._id, { status: before }));
      refreshStats();
    } catch (error) {
      patchItem(item._id, item);
      fail(error, 'Could not undo that');
    }
  }

  async function rename(item: GroceryItem, name: string) {
    patchItem(item._id, { name });
    try {
      patchItem(item._id, await updateItem(http, item._id, { name }));
    } catch (error) {
      patchItem(item._id, { name: item.name });
      fail(error, 'Could not rename that item');
    }
  }

  /** "How to divert?" asks DiVA: the answer depends on the thing and where they are. */
  async function divert(item: GroceryItem) {
    const here = await location.getCurrentPosition().catch(() => null);
    const place = here ?? undefined;
    openChatSection('grocery');
    askDivaWith(buildDivertQuestion(item, place), buildDivertContext(item, place));
    navigation.navigate('/ai');
  }

  /** Made on this page: on top of Recipes, which opens to show it. */
  function recipeMade(saved: SavedRecipe) {
    addRecipe(saved);
    setMakingRecipe(false);
    setView('recipes');
    setFreshRecipeId(saved.id);
    setTimeout(() => setFreshRecipeId(null), 2500);
  }

  const newScan = () => navigation.replace('/ai/grocery');
  const hasStats = !!stats && (stats.used > 0 || stats.wasted > 0);

  const renderRow = (item: GroceryItem) => (
    <HistoryItemRow
      key={item._id}
      item={item}
      busy={busyId === item._id}
      // The photo's numbers only mean something next to the photo.
      showTag={view === 'history'}
      onToggleReminder={() => void toggleReminder(item)}
      onOpen={() => setActing(item)}
      onDivert={() => void divert(item)}
      onUsed={() => startSettle(item, 'consumed')}
      onDelete={() => startSettle(item, 'discarded')}
    />
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <GroceryAppHeader
        right={<GroceryNewScan onPress={newScan} />}
      />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 + insets.bottom }}
      >
        {problem ? (
          <Pressable onPress={() => setProblem(null)} style={{ marginBottom: 8, borderRadius: 12, backgroundColor: '#FEE2E2', padding: 10 }}>
            <Text style={{ fontSize: 13, color: '#B91C1C' }}>{problem}</Text>
          </Pressable>
        ) : null}

        {loading ? (
          <View testID="grocery-history-skeleton">
            <View style={{ marginTop: 6, height: 160, borderRadius: 38, backgroundColor: '#F1F5F9' }} />
            <View style={{ marginTop: 36, height: 40, borderRadius: 999, backgroundColor: '#F8FAFC' }} />
            {[0, 1, 2].map((i) => (
              <View key={i} style={{ marginTop: 12, height: 92, borderRadius: 22, backgroundColor: '#F8FAFC' }} />
            ))}
          </View>
        ) : null}

        {!loading && hasStats && stats ? (
          <LastThirtyDaysCard
            share={stats.savedShare ?? 0}
            foods={stats.foods}
            buyLess={stats.buyLess}
            onMakeRecipe={expiring.length > 0 ? () => setMakingRecipe(true) : undefined}
          />
        ) : null}

        {!loading && !hasStats && expiring.length > 0 ? (
          // No stats card yet: "Make a recipe →" on its own. With the card, the button is in it.
          // It opens the recipe sheet, not the chat.
          <View style={{ marginBottom: 16, alignItems: 'flex-end' }}>
            <Pressable
              testID="grocery-make-recipe"
              onPress={() => setMakingRecipe(true)}
              style={{ height: 36, width: 132, borderRadius: 999, backgroundColor: '#D3FD5D', alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ fontSize: 14, color: '#010B02' }}>Make a recipe →</Text>
            </Pressable>
          </View>
        ) : null}

        {loading ? null : scans.length === 0 ? (
          <View style={{ paddingVertical: 48, alignItems: 'center' }}>
            <Text style={{ fontSize: 15, fontFamily: theme.font.semibold, color: '#1A1A2E' }}>No scans yet</Text>
            <Text style={{ marginTop: 4, fontSize: 13, color: '#64748B' }}>
              Scan your shopping and it&apos;ll all be kept here.
            </Text>
            <Pressable
              testID="grocery-first-scan"
              onPress={newScan}
              style={{ marginTop: 16, borderRadius: 999, backgroundColor: '#D1FF52', paddingHorizontal: 20, paddingVertical: 10 }}
            >
              <Text style={{ fontSize: 14, fontFamily: theme.font.bold, color: '#14361B' }}>Scan my groceries</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Three views: what's still to use, every shop so far, and the recipes made. */}
            <View accessibilityRole="tablist" style={{ marginTop: 16, flexDirection: 'row', borderRadius: 999, backgroundColor: '#F1F3EF', padding: 4 }}>
              {(
                [
                  ['expiring', 'Expiring', expiring.length],
                  ['history', 'History', null],
                  ['recipes', 'Recipes', recipes.length],
                ] as const
              ).map(([key, label, count]) => {
                const on = view === key;
                return (
                  <Pressable
                    key={key}
                    testID={`grocery-tab-${key}`}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                    onPress={() => setView(key)}
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      borderRadius: 999,
                      paddingVertical: 8,
                      backgroundColor: on ? '#ffffff' : 'transparent',
                    }}
                  >
                    <Text style={{ fontSize: 14, fontFamily: theme.font.semibold, color: on ? '#010B02' : '#5D6659' }}>
                      {label}
                    </Text>
                    {count !== null ? (
                      <View style={{ borderRadius: 999, paddingHorizontal: 6, backgroundColor: on ? '#DCFE77' : 'rgba(0,0,0,0.05)' }}>
                        <Text style={{ fontSize: 11, fontFamily: theme.font.semibold, color: on ? '#1E0D2A' : '#5D6659' }}>
                          {count}
                        </Text>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>

            {view !== 'recipes' ? (
              <Text style={{ marginTop: 16, paddingHorizontal: 8, fontSize: 12, color: '#8A8F87' }}>
                Tap a card for details
              </Text>
            ) : null}

            <View style={{ marginTop: 8, paddingHorizontal: 2 }}>
              {view === 'recipes' ? (
                recipesLoading ? (
                  <View testID="grocery-recipes-loading" style={{ gap: 12 }}>
                    {[0, 1, 2].map((i) => (
                      <View key={i} style={{ height: 92, borderRadius: 18, backgroundColor: '#F8FAFC' }} />
                    ))}
                  </View>
                ) : recipes.length === 0 ? (
                  <View style={{ paddingVertical: 48, alignItems: 'center' }}>
                    <Text style={{ fontSize: 15, fontFamily: theme.font.semibold, color: '#1A1A2E' }}>No recipes yet</Text>
                    <Text style={{ marginTop: 4, maxWidth: 250, textAlign: 'center', fontSize: 13, color: '#64748B' }}>
                      Tap Make a recipe and DiVA will make one from what&apos;s about to expire.
                    </Text>
                  </View>
                ) : (
                  <View>
                    {recipes.map((saved) => (
                      <RecipeCard
                        key={saved.id}
                        recipe={saved.recipe}
                        feedbackRef={saved.id}
                        highlight={saved.id === freshRecipeId}
                      />
                    ))}
                  </View>
                )
              ) : view === 'expiring' ? (
                expiring.length > 0 ? (
                  <View style={{ gap: 12 }}>{expiring.map(renderRow)}</View>
                ) : (
                  <Text style={{ paddingVertical: 40, textAlign: 'center', fontSize: 14, color: '#64748B' }}>
                    Nothing left in your list. Everything&apos;s been used or cleared.
                  </Text>
                )
              ) : (
                <View style={{ gap: 28 }}>
                  {scans.map((scan) => (
                    <View key={scan.cartId}>
                      {/* The shop itself: small photo, when, and how much was in it. */}
                      <View style={{ marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        {scan.imageUrl ? (
                          <Image source={{ uri: scan.imageUrl }} style={{ width: 64, height: 64, borderRadius: 16 }} />
                        ) : (
                          <View style={{ width: 64, height: 64, borderRadius: 16, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' }}>
                            <Text style={{ fontSize: 10, color: '#94A3B8' }}>No photo</Text>
                          </View>
                        )}
                        <View>
                          <Text style={{ fontSize: 14, fontFamily: theme.font.bold, color: '#1A1A2E' }}>{scanDate(scan.scannedAt)}</Text>
                          <Text style={{ fontSize: 12, color: '#64748B' }}>{scanCount(scan)}</Text>
                        </View>
                      </View>
                      <View style={{ gap: 12 }}>{scan.items.map(renderRow)}</View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>

      {shared && !undo ? (
        <UndoBar
          bottom={16 + insets.bottom}
          message={`${shared.name} shared with your friends`}
          onUndo={() => void unshare()}
          onDismiss={() => setShared(null)}
          action={{ label: 'See Friends', onPress: () => navigation.navigate('/friends') }}
        />
      ) : null}

      {undo ? (
        <UndoBar
          // No DiVA bar under it any more: web's "no nav at all" 1rem.
          bottom={16 + insets.bottom}
          message={`${undo.count > 1 ? `${undo.count} × ` : ''}${undo.item.name} marked ${
            undo.status === 'consumed' ? 'used' : 'thrown away'
          }`}
          onUndo={() => void undoSettle()}
          onDismiss={() => setUndo(null)}
          // Used it up? Its packaging still has somewhere to go.
          action={
            undo.status === 'consumed'
              ? {
                  label: undo.item.packaging?.primaryType
                    ? undo.item.packaging.primaryType === 'organic'
                      ? 'Find compost drop-off'
                      : `Find ${undo.item.packaging.primaryType} drop-off`
                    : 'Find a drop-off',
                  onPress: () => navigation.navigate(recycleHref(undo.item.packaging)),
                }
              : undefined
          }
        />
      ) : null}

      {acting ? (
        <ItemActionsSheet
          item={acting}
          onClose={() => setActing(null)}
          onChangeDate={() => {
            setPicking(acting);
            setActing(null);
          }}
          onRename={(name) => void rename(acting, name)}
          onUsed={() => {
            setActing(null);
            startSettle(acting, 'consumed');
          }}
          onThrown={() => {
            setActing(null);
            startSettle(acting, 'discarded');
          }}
          onShare={
            developer.on && (acting.status === 'active' || acting.status === 'expired')
              ? () => void shareItem(acting)
              : undefined
          }
        />
      ) : null}

      {counting ? (
        <SettleCountSheet
          itemName={counting.item.name}
          quantity={counting.item.quantity ?? 1}
          status={counting.status}
          onCancel={() => setCounting(null)}
          onConfirm={(count) => {
            const { item, status } = counting;
            setCounting(null);
            void settle(item, status, count);
          }}
        />
      ) : null}

      {makingRecipe ? (
        <MakeRecipeSheet items={expiring} onClose={() => setMakingRecipe(false)} onMade={recipeMade} />
      ) : null}

      {picking ? (
        <ExpiryDatePicker
          itemName={picking.name}
          value={picking.expiresOn}
          saving={busyId === picking._id}
          onCancel={() => setPicking(null)}
          onSave={(date) => void saveDate(date)}
        />
      ) : null}
    </View>
  );
}
