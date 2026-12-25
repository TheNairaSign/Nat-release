import { useState, type ReactNode } from 'react';
import { PanResponder, Pressable, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { moveCard, type MapPanelFocus } from '@/core/where';
import { useTheme } from '@/shared/theme';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import { CameraGlyph, XGlyph } from '@/shared/ui/icons/featherGlyphs';
import { EVENTS_BIN_SVG, WHERE_MAP_SVG } from '@/shared/ui/icons/homeAppIcons';
import { LandmarkGlyph } from '@/shared/ui/icons/whereGlyphs';
import { Text } from '@/shared/ui/Text';

const ROW = 64;

function DragHandle() {
  return (
    <View style={{ width: 22, flexDirection: 'row', justifyContent: 'center', gap: 4 }}>
      {[0, 1].map((col) => (
        <View key={col} style={{ gap: 4 }}>
          {[0, 1, 2].map((row) => (
            <View key={row} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: 'rgba(30,13,42,0.3)' }} />
          ))}
        </View>
      ))}
    </View>
  );
}

function SheetRow({
  index,
  count,
  name,
  sub,
  tint,
  icon,
  testID,
  onMove,
  onDrop,
}: {
  index: number;
  count: number;
  name: string;
  sub: string;
  tint: string;
  icon: ReactNode;
  testID: string;
  onMove: (by: number) => void;
  onDrop: (dy: number) => void;
}) {
  const [dy, setDy] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [responder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => setDragging(true),
      onPanResponderMove: (_, g) => setDy(g.dy),
      onPanResponderRelease: (_, g) => {
        setDy(0);
        setDragging(false);
        onDrop(g.dy);
      },
      onPanResponderTerminate: () => {
        setDy(0);
        setDragging(false);
      },
    }),
  );
  const theme = useTheme();
  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={`${index + 1}. ${name}`}
      accessibilityActions={[
        { name: 'moveUp', label: `Move ${name} up` },
        { name: 'moveDown', label: `Move ${name} down` },
      ]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'moveUp' && index > 0) onMove(-1);
        if (event.nativeEvent.actionName === 'moveDown' && index < count - 1) onMove(1);
      }}
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: index * ROW,
        height: 56,
        zIndex: dragging ? 10 : 0,
        transform: [{ translateY: dy }],
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderRadius: 16,
        paddingHorizontal: 12,
        backgroundColor: dragging ? '#ffffff' : '#F7F9F7',
        boxShadow: dragging ? '0 10px 30px rgba(15,23,42,0.16)' : undefined,
      }}
    >
      <Text style={{ width: 16, textAlign: 'center', fontSize: 12, fontFamily: theme.font.semibold, color: 'rgba(30,13,42,0.35)' }}>
        {index + 1}
      </Text>
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
        {icon}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ fontSize: 15, fontFamily: theme.font.semibold, color: '#010B02' }}>
          {name}
        </Text>
        <Text numberOfLines={1} style={{ fontSize: 12, color: 'rgba(30,13,42,0.5)' }}>
          {sub}
        </Text>
      </View>
      <View {...responder.panHandlers} accessibilityLabel={`Drag ${name}`} hitSlop={8} style={{ paddingVertical: 8 }}>
        <DragHandle />
      </View>
    </View>
  );
}

export function CardOrderSheet({
  open,
  order,
  defaultOrder,
  townName,
  onSave,
  onClose,
}: {
  open: boolean;
  order: MapPanelFocus[];
  defaultOrder: MapPanelFocus[];
  townName?: string | null;
  onSave: (order: MapPanelFocus[]) => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  const [items, setItems] = useState<MapPanelFocus[]>(order);
  const [openedWith, setOpenedWith] = useState<string | null>(null);
  const key = open ? order.join() : null;
  if (key !== openedWith) {
    setOpenedWith(key);
    if (open) setItems(order);
  }

  const meta: Record<MapPanelFocus, { name: string; sub: string; tint: string; icon: ReactNode }> = {
    points: {
      name: 'Diversion Points',
      sub: 'Where to drop off, recycle and more',
      tint: '#E6F9B0',
      icon: <SvgXml xml={WHERE_MAP_SVG} width={20} height={20} />,
    },
    events: {
      name: 'Diversion Events',
      sub: 'Pop-up collections and drives',
      tint: '#C3F2C9',
      icon: <SvgXml xml={EVENTS_BIN_SVG} width={19} height={20} />,
    },
    curbside: {
      name: 'Curbside',
      sub: 'Things left out near you',
      tint: '#FFDDB0',
      icon: <CameraGlyph color="#7A4B12" size={18} />,
    },
    municipal: {
      name: townName || 'Your map',
      sub: 'The map you subscribed to',
      tint: '#EDF2F9',
      icon: <LandmarkGlyph color="#4F5F80" size={19} />,
    },
  };

  const isDefault = items.join() === defaultOrder.join();

  return (
    <BottomSheet open={open} onClose={onClose} testID="card-order-sheet">
      <View style={{ paddingHorizontal: 4, paddingTop: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 20, fontFamily: theme.font.semibold, color: '#010B02' }}>Order your cards</Text>
            <Text style={{ marginTop: 2, fontSize: 14, color: 'rgba(30,13,42,0.55)' }}>
              Drag them into the order you want. The first one opens first.
            </Text>
          </View>
          <Pressable
            accessibilityLabel="Close"
            onPress={onClose}
            style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#F3F6F3', alignItems: 'center', justifyContent: 'center' }}
          >
            <XGlyph color="rgba(30,13,42,0.6)" size={16} />
          </Pressable>
        </View>
        <View style={{ marginTop: 20, height: items.length * ROW - 8 }}>
          {items.map((card, index) => (
            <SheetRow
              key={card}
              index={index}
              count={items.length}
              testID={`card-order-${card}`}
              {...meta[card]}
              onMove={(by) =>
                setItems((list) => {
                  const from = list.indexOf(card);
                  return moveCard(list, from, from + by);
                })
              }
              onDrop={(dy) =>
                setItems((list) => {
                  const from = list.indexOf(card);
                  const to = Math.min(list.length - 1, Math.max(0, from + Math.round(dy / ROW)));
                  return moveCard(list, from, to);
                })
              }
            />
          ))}
        </View>
        <View style={{ marginTop: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <Pressable
            testID="card-order-reset"
            disabled={isDefault}
            onPress={() => setItems(defaultOrder)}
            style={{ paddingHorizontal: 12, paddingVertical: 8, opacity: isDefault ? 0.4 : 1 }}
          >
            <Text style={{ fontSize: 14, fontFamily: theme.font.medium, color: 'rgba(30,13,42,0.6)' }}>Reset to default</Text>
          </Pressable>
          <Pressable
            testID="card-order-done"
            onPress={() => onSave(items)}
            style={{ borderRadius: theme.radius.pill, backgroundColor: '#111111', paddingHorizontal: 24, paddingVertical: 10 }}
          >
            <Text style={{ fontSize: 14, fontFamily: theme.font.semibold, color: '#ffffff' }}>Done</Text>
          </Pressable>
        </View>
      </View>
    </BottomSheet>
  );
}
