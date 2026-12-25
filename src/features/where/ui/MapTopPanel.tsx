import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { Dimensions, Pressable, ScrollView, View } from 'react-native';

import { capitalizeChip } from '@/core/materials';
import {
  type EventCategoryChip,
  eventsLabel,
  materialEventsLabel,
  materialEventsPill,
  type MapPanelFocus,
  type OrganizationResult,
  type WherePlace,
} from '@/core/where';
import { useTheme } from '@/shared/theme';
import { FilterGlyph, SearchGlyph } from '@/shared/ui/icons/glyphs';
import { Text } from '@/shared/ui/Text';

import { SnapCarousel } from '@/shared/ui/SnapCarousel';

import { MapSearchPanel } from './MapSearchPanel';

// Web's SnapCardCarousel for Where (main) is `w-[88%]`, `pl-[4%]`, `pr-[6%]`, `gap-4`,
// no `scaleInactive`. On a phone that leaves ~12pt of the Events card showing, which
// feedback said reads as no card at all, so the card is a little narrower here (84%,
// 12pt gap: ~30pt of Events peeks in). The old 92% card shrunk the inactive one too.
const SCREEN_WIDTH = Dimensions.get('window').width;
const PAD_LEFT = Math.round(SCREEN_WIDTH * 0.04);
const PAD_RIGHT = Math.round(SCREEN_WIDTH * 0.06);

export function MapTopPanel({
  focus,
  onFocus,
  chips,
  chipsLoading,
  selectedMaterial,
  onSelectMaterial,
  searchOpen,
  onOpenSearch,
  onCloseSearch,
  searchQuery,
  onSearchQuery,
  searchResults,
  onSelectPlace,
  filterOpen,
  onToggleFilter,
  hasActiveFilters,
  eventsCount,
  eventsReady,
  organization,
  origin,
  searchOrganizations,
  onSelectOrganization,
  searchMaterialTypes,
  onShowMaterialEvents,
  eventCategoryChips = [],
  eventCategory = null,
  onEventCategoryChange,
  order = ['points', 'events'],
  renderCard,
}: {
  order?: MapPanelFocus[];
  renderCard?: (key: 'municipal' | 'curbside', onChipGesture: (active: boolean) => void) => ReactNode;
  focus: MapPanelFocus;
  onFocus: (focus: MapPanelFocus) => void;
  chips: string[];
  chipsLoading: boolean;
  selectedMaterial: string | null;
  onSelectMaterial: (material: string | null) => void;
  searchOpen: boolean;
  onOpenSearch: () => void;
  onCloseSearch: () => void;
  searchQuery: string;
  onSearchQuery: (value: string) => void;
  searchResults: WherePlace[];
  onSelectPlace: (place: WherePlace) => void;
  filterOpen: boolean;
  onToggleFilter: () => void;
  hasActiveFilters: boolean;
  eventsCount: number;
  eventsReady: boolean;
  organization?: string | null;
  /** Passed down so search results can show their distance. */
  origin?: { latitude: number; longitude: number } | null;
  searchOrganizations?: OrganizationResult[];
  onSelectOrganization?: (name: string) => void;
  searchMaterialTypes?: string[];
  /** "N events nearby take metal →": opens Events, already narrowed to the material. */
  onShowMaterialEvents?: () => void;
  /** Events card chips (Dec 12, web): only kinds that have events; null is All. */
  eventCategoryChips?: EventCategoryChip[];
  eventCategory?: string | null;
  onEventCategoryChange?: (key: string | null) => void;
}) {
  const theme = useTheme();
  const iconActive = filterOpen || hasActiveFilters;
  // Web: chips when the events counted are of more than one kind (not while narrowed to a
  // material from Points); the count then moves up into the card's small line.
  const showEventChips =
    Boolean(onEventCategoryChange) &&
    eventsReady &&
    !selectedMaterial &&
    eventCategoryChips.length > 1;
  const eventsCountText =
    eventsCount === 0 && eventCategory ? 'None of these close to you' : eventsLabel(eventsCount);
  // Mirrors web's `chipGestureRef`: while a chip drag is in flight the card
  // carousel is locked, so the swipe scrolls the materials rather than paging
  // the card.
  const [chipGesture, setChipGesture] = useState(false);
  const chipScrollRef = useRef<ScrollView>(null);
  // Chip x-offsets live in state, not a ref, so the scroll effect re-runs when
  // a chip is measured after the selection was already set. Holding them in a
  // ref meant the effect could run before `onLayout` and then never again.
  const [chipOffsets, setChipOffsets] = useState<Record<string, number>>({});
  // Guards the auto-scroll so it fires once per selection. `onLayout` fires on
  // every layout pass, so scrolling from there yanked the row back to the
  // selected chip whenever the card re-laid out under the user's finger.
  const scrolledForRef = useRef<string | null>(null);

  // Web's chip row (WhereMapbox.tsx) is a plain `overflow-x-auto` strip with no
  // scroll-into-view: on a wide screen every chip is visible. On a phone the
  // material picked on Home is usually off-screen, so bring it into view.
  useEffect(() => {
    if (!selectedMaterial) {
      scrolledForRef.current = null;
      return;
    }
    if (chipsLoading) return;
    if (scrolledForRef.current === selectedMaterial) return;
    const x = chipOffsets[selectedMaterial];
    if (x == null) return;
    scrolledForRef.current = selectedMaterial;
    chipScrollRef.current?.scrollTo({ x: Math.max(0, x - 24), animated: true });
  }, [selectedMaterial, chipsLoading, chipOffsets]);

  const extra = (key: 'municipal' | 'curbside') => renderCard?.(key, setChipGesture) ?? null;
  const cards: Record<MapPanelFocus, ReactNode> = {
    points: (
          <View
            key="points"
            testID="where-points-card"
            style={{
              minHeight: theme.layout.whereCardMinHeight,
              backgroundColor: theme.color.mapPoints,
              borderRadius: theme.radius.card28,
              padding: 20,
            }}
          >
            {searchOpen ? (
              <MapSearchPanel
                query={searchQuery}
                onQuery={onSearchQuery}
                onCancel={onCloseSearch}
                results={searchResults}
                onSelect={onSelectPlace}
                origin={origin}
                organizations={searchOrganizations}
                onSelectOrganization={onSelectOrganization}
                materialTypes={searchMaterialTypes}
                onSelectMaterialType={onSelectMaterial}
              />
            ) : (
              <>
                <View
                  style={{
                    width: '100%',
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                  }}
                >
                  <View style={{ flex: 1, minWidth: 0, paddingRight: 8 }}>
                    {organization ? (
                      <Text
                        style={{
                          fontSize: 11,
                          fontFamily: theme.font.semibold,
                          color: theme.color.textMuted,
                          textTransform: 'uppercase',
                          letterSpacing: 0.8,
                          marginBottom: 4,
                        }}
                        numberOfLines={1}
                      >
                        {organization}
                      </Text>
                    ) : null}
                    <Text
                      style={{
                        fontSize: 20,
                        fontFamily: theme.font.bold,
                        color: theme.color.text,
                        // web: leading-tight
                        lineHeight: 25,
                      }}
                    >
                      Diversion Points
                    </Text>
                    {/* web: line-clamp-2 — without a cap a long subtitle grows
                        the header and pushes the chip row out of the card. */}
                    <Text
                      variant="small"
                      muted
                      numberOfLines={2}
                      style={{ marginTop: 4 }}
                    >
                      Where to drop-off, recycle and more
                    </Text>
                  </View>
                  {/* With Events showing, only this card's right edge peeks in at the left,
                      and the funnel looked loose on the map (Dec 8: "The Funnel is off the
                      card"). Its buttons wait for the card to come back. */}
                  <View
                    testID="where-points-actions"
                    pointerEvents={focus === 'points' ? 'auto' : 'none'}
                    style={{ flexDirection: 'row', flexShrink: 0, gap: 4, opacity: focus === 'points' ? 1 : 0 }}
                  >
                    <Pressable
                      testID="where-search"
                      accessibilityRole="button"
                      accessibilityLabel="Search locations"
                      onPress={onOpenSearch}
                      style={{
                        width: theme.layout.whereIconBtn,
                        height: theme.layout.whereIconBtn,
                        borderRadius: theme.radius.pill,
                        borderWidth: 1,
                        borderColor: theme.color.borderSolid,
                        backgroundColor: theme.color.surface,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <SearchGlyph color={theme.color.textMuted} size={14} />
                    </Pressable>
                    <Pressable
                      testID="where-filter"
                      accessibilityRole="button"
                      onPress={onToggleFilter}
                      style={{
                        width: theme.layout.whereIconBtn,
                        height: theme.layout.whereIconBtn,
                        borderRadius: theme.radius.pill,
                        borderWidth: 1,
                        borderColor: iconActive
                          ? theme.color.ink
                          : theme.color.borderSolid,
                        backgroundColor: iconActive
                          ? theme.color.ink
                          : theme.color.surface,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <FilterGlyph
                        color={
                          iconActive
                            ? theme.color.accentText
                            : theme.color.textMuted
                        }
                      />
                    </Pressable>
                  </View>
                </View>
                {/* This row lives inside the horizontal card carousel, so
                    without `nestedScrollEnabled` the outer ScrollView takes the
                    gesture and a chip swipe slides the whole card instead —
                    you could never scroll past the first few materials. */}
                <ScrollView
                  ref={chipScrollRef}
                  horizontal
                  nestedScrollEnabled
                  directionalLockEnabled
                  showsHorizontalScrollIndicator={false}
                  onTouchStart={() => setChipGesture(true)}
                  onTouchEnd={() => setChipGesture(false)}
                  onTouchCancel={() => setChipGesture(false)}
                  onMomentumScrollEnd={() => setChipGesture(false)}
                  style={{ marginTop: 12, height: theme.layout.chipRowHeight }}
                  contentContainerStyle={{ gap: 8, alignItems: 'center' }}
                >
                  {chipsLoading
                    ? [0, 1, 2].map((key) => (
                        <View
                          key={key}
                          style={{
                            width: 72,
                            height: 36,
                            borderRadius: theme.radius.pill,
                            backgroundColor: 'rgba(0,0,0,0.08)',
                          }}
                        />
                      ))
                    : ['All', ...chips].map((chip) => {
                        const value = chip === 'All' ? null : chip;
                        const active =
                          selectedMaterial === value && focus === 'points';
                        return (
                          <Pressable
                            key={chip}
                            testID={`where-chip-${chip}`}
                            onLayout={(event) => {
                              if (!value) return;
                              const { x } = event.nativeEvent.layout;
                              setChipOffsets((prev) =>
                                prev[value] === x
                                  ? prev
                                  : { ...prev, [value]: x },
                              );
                            }}
                            onPress={() => {
                              onFocus('points');
                              onSelectMaterial(value);
                            }}
                            style={{
                              paddingHorizontal: 16,
                              paddingVertical: 8,
                              borderRadius: theme.radius.pill,
                              backgroundColor: active
                                ? theme.color.ink
                                : theme.color.mapChipIdle,
                              borderWidth: active ? 0 : 1,
                              borderColor: 'rgba(0,0,0,0.1)',
                            }}
                          >
                            <Text
                              variant="small"
                              style={{
                                fontFamily: theme.font.semibold,
                                color: active
                                  ? theme.color.accentText
                                  : theme.color.ink,
                              }}
                            >
                              {chip === 'All' ? 'All' : capitalizeChip(chip)}
                            </Text>
                          </Pressable>
                        );
                      })}
                </ScrollView>
              </>
            )}
          </View>
    ),
    events: (
          <Pressable
            key="events"
            testID="where-events-card"
            onPress={() => onFocus('events')}
            style={{
              minHeight: theme.layout.whereCardMinHeight,
              backgroundColor: theme.color.mapEvents,
              borderRadius: theme.radius.card28,
              padding: 20,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {organization ? (
              <Text
                style={{
                  fontSize: 11,
                  fontFamily: theme.font.semibold,
                  color: theme.color.textMuted,
                  textTransform: 'uppercase',
                  letterSpacing: 0.8,
                  marginBottom: 4,
                }}
                numberOfLines={1}
              >
                {organization}
              </Text>
            ) : null}
            <Text
              style={{
                fontSize: 21.6,
                fontFamily: theme.font.bold,
                color: theme.color.text,
                textAlign: 'center',
                // web: leading-tight + tracking-tight on the centered variant
                lineHeight: 27,
                letterSpacing: -0.54,
              }}
            >
              Diversion Events
            </Text>
            <Text
              variant="small"
              muted
              numberOfLines={2}
              style={{ marginTop: 4, textAlign: 'center' }}
            >
              Pop-up collections and drives
            </Text>
            {/* web (Nov 2): a smaller second line, a tip about using the map */}
            <Text
              testID="where-events-hint"
              style={{ marginTop: 2, fontSize: 12.8, color: '#64748b', textAlign: 'center' }}
            >
              {showEventChips ? eventsCountText : 'Zoom out to see more'}
            </Text>
            {showEventChips ? (
              <ScrollView
                horizontal
                nestedScrollEnabled
                directionalLockEnabled
                showsHorizontalScrollIndicator={false}
                onTouchStart={() => setChipGesture(true)}
                onTouchEnd={() => setChipGesture(false)}
                onTouchCancel={() => setChipGesture(false)}
                onMomentumScrollEnd={() => setChipGesture(false)}
                style={{ marginTop: 12, height: theme.layout.chipRowHeight, alignSelf: 'stretch' }}
                contentContainerStyle={{ gap: 8, alignItems: 'center' }}
              >
                {[{ key: null as string | null, label: 'All' }, ...eventCategoryChips].map((chip) => {
                  const active = eventCategory === chip.key;
                  return (
                    <Pressable
                      key={chip.key ?? 'all'}
                      testID={`where-event-chip-${chip.key ?? 'all'}`}
                      onPress={() => {
                        onFocus('events');
                        onEventCategoryChange?.(
                          chip.key && eventCategory === chip.key ? null : chip.key,
                        );
                      }}
                      style={{
                        paddingHorizontal: 16,
                        paddingVertical: 8,
                        borderRadius: theme.radius.pill,
                        backgroundColor: active ? theme.color.ink : theme.color.mapChipIdle,
                        borderWidth: active ? 0 : 1,
                        borderColor: 'rgba(0,0,0,0.1)',
                      }}
                    >
                      <Text
                        variant="small"
                        style={{
                          fontFamily: theme.font.semibold,
                          color: active ? theme.color.accentText : theme.color.ink,
                        }}
                      >
                        {chip.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : (
            <View
              style={{
                marginTop: 12,
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 20,
                paddingVertical: 8,
                borderRadius: theme.radius.pill,
                backgroundColor: theme.color.mapChipIdle,
                borderWidth: 1,
                borderColor: 'rgba(0,0,0,0.05)',
              }}
            >
              <Text
                variant="small"
                style={{
                  fontFamily: theme.font.semibold,
                  color: theme.color.label,
                }}
              >
                {!eventsReady
                  ? '…'
                  : selectedMaterial
                    ? materialEventsLabel(eventsCount, selectedMaterial)
                    : eventsCountText}
              </Text>
              {/* Clearing the material shows every event again (web's ×). */}
              {eventsReady && selectedMaterial ? (
                <Pressable
                  testID="where-events-clear-material"
                  accessibilityLabel="Show all events"
                  hitSlop={8}
                  onPress={() => onSelectMaterial(null)}
                  style={{ marginLeft: 8 }}
                >
                  <Text style={{ fontSize: 14, color: '#64748b' }}>✕</Text>
                </Pressable>
              ) : null}
            </View>
            )}
          </Pressable>
    ),
    municipal: extra('municipal'),
    curbside: extra('curbside'),
  };
  const cardKeys = order.filter((key) => cards[key] != null);

  return (
    <View>
      <SnapCarousel
        activeIndex={Math.max(0, cardKeys.indexOf(focus))}
        onActiveIndexChange={(index) => onFocus(cardKeys[index] ?? 'points')}
        cardWidthRatio={0.84}
        scrollEnabled={!chipGesture}
        padLeft={PAD_LEFT}
        padRight={PAD_RIGHT}
        gap={12}
      >
        {cardKeys.map((key) => (
          <Fragment key={key}>{cards[key]}</Fragment>
        ))}
      </SnapCarousel>
      {/* Web (Nov 18): events near them that take the picked material, one tap away. */}
      {(focus === 'points' || focus === 'municipal') &&
      selectedMaterial &&
      eventsReady &&
      eventsCount > 0 &&
      onShowMaterialEvents ? (
        <Pressable
          testID="where-material-events"
          accessibilityRole="button"
          onPress={onShowMaterialEvents}
          style={{
            alignSelf: 'flex-start',
            marginLeft: PAD_LEFT,
            marginTop: 8,
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: theme.radius.pill,
            backgroundColor: '#FFE7C2',
            borderWidth: 1,
            borderColor: '#F5C77E',
            shadowColor: '#000',
            shadowOpacity: 0.12,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 2 },
            elevation: 3,
          }}
        >
          <Text style={{ fontSize: 13, fontFamily: theme.font.semibold, color: '#5A3500' }}>
            {materialEventsPill(eventsCount, selectedMaterial)}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
