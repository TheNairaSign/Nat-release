import Svg, {
  Circle,
  Line,
  Path,
  Polygon,
  Polyline,
  Rect,
} from 'react-native-svg';

/**
 * Feather icons used by the AI landing capability tiles, transcribed from
 * `react-icons/fi` (the exact geometry the web client renders).
 *
 * Feather is stroke-based, not filled — every shape uses `stroke` with
 * width 2, round caps and round joins, and no fill.
 */
export type FeatherGlyphProps = {
  color: string;
  size: number;
};

const stroke = {
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none',
};

export function MapPinGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"
        stroke={color}
        {...stroke}
      />
      <Circle cx="12" cy="10" r="3" stroke={color} {...stroke} />
    </Svg>
  );
}

export function CalendarGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect
        x="3"
        y="4"
        width="18"
        height="18"
        rx="2"
        ry="2"
        stroke={color}
        {...stroke}
      />
      <Line x1="16" y1="2" x2="16" y2="6" stroke={color} {...stroke} />
      <Line x1="8" y1="2" x2="8" y2="6" stroke={color} {...stroke} />
      <Line x1="3" y1="10" x2="21" y2="10" stroke={color} {...stroke} />
    </Svg>
  );
}

export function TrendingUpGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Polyline
        points="23 6 13.5 15.5 8.5 10.5 1 18"
        stroke={color}
        {...stroke}
      />
      <Polyline points="17 6 23 6 23 12" stroke={color} {...stroke} />
    </Svg>
  );
}

/**
 * lucide-react `MoreVertical` (aliased to `EllipsisVertical`): three r=1
 * circles at cy 5 / 12 / 19 on a 24×24 box, stroked at width 2. Used for the
 * AI chat options button.
 */
export function MoreVerticalGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="5" r="1" stroke={color} {...stroke} />
      <Circle cx="12" cy="12" r="1" stroke={color} {...stroke} />
      <Circle cx="12" cy="19" r="1" stroke={color} {...stroke} />
    </Svg>
  );
}

/** Feather `FiPackage` — the Materials row icon in the Where search panel. */
export function PackageGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Line x1="16.5" y1="9.4" x2="7.5" y2="4.21" stroke={color} {...stroke} />
      <Path
        d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"
        stroke={color}
        {...stroke}
      />
      <Polyline
        points="3.27 6.96 12 12.01 20.73 6.96"
        stroke={color}
        {...stroke}
      />
      <Line x1="12" y1="22.08" x2="12" y2="12" stroke={color} {...stroke} />
    </Svg>
  );
}

/**
 * Heroicons `HiOfficeBuilding` — the Organizations row icon. Unlike the
 * Feather set this one is filled, on a 20x20 box, and needs evenodd fill.
 */
export function BuildingGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Path
        fillRule="evenodd"
        d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z"
        fill={color}
      />
    </Svg>
  );
}

/** Feather `FiCamera` — the change-photo control on the profile avatar. */
export function CameraGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"
        stroke={color}
        {...stroke}
      />
      <Circle cx="12" cy="13" r="4" stroke={color} {...stroke} />
    </Svg>
  );
}

/** FiArrowUpRight; web draws it at strokeWidth 2.5 on the tokens stat. */
export function ArrowUpRightGlyph({
  color,
  size,
  strokeWidth = 2,
}: FeatherGlyphProps & { strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Line x1="7" y1="17" x2="17" y2="7" stroke={color} {...stroke} strokeWidth={strokeWidth} />
      <Polyline points="7 7 17 7 17 17" stroke={color} {...stroke} strokeWidth={strokeWidth} />
    </Svg>
  );
}

/** FiCheck; web's "Your tier" mark uses strokeWidth 3. */
export function CheckGlyph({
  color,
  size,
  strokeWidth = 2,
}: FeatherGlyphProps & { strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Polyline points="20 6 9 17 4 12" stroke={color} {...stroke} strokeWidth={strokeWidth} />
    </Svg>
  );
}

/** FiExternalLink */
export function ExternalLinkGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" stroke={color} {...stroke} />
      <Polyline points="15 3 21 3 21 9" stroke={color} {...stroke} />
      <Line x1="10" y1="14" x2="21" y2="3" stroke={color} {...stroke} />
    </Svg>
  );
}

/** FiAlertTriangle */
export function AlertTriangleGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"
        stroke={color}
        {...stroke}
      />
      <Line x1="12" y1="9" x2="12" y2="13" stroke={color} {...stroke} />
      <Line x1="12" y1="17" x2="12.01" y2="17" stroke={color} {...stroke} />
    </Svg>
  );
}

/** FiClock */
export function ClockGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="10" stroke={color} {...stroke} />
      <Polyline points="12 6 12 12 16 14" stroke={color} {...stroke} />
    </Svg>
  );
}

/** FiStar; web fills it (`fill-[#F5B301]`) once rated. */
export function FeatherStarGlyph({
  color,
  size,
  filled = false,
  strokeWidth = 2,
}: FeatherGlyphProps & { filled?: boolean; strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Polygon
        points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
        stroke={color}
        {...stroke}
        strokeWidth={strokeWidth}
        fill={filled ? color : 'none'}
      />
    </Svg>
  );
}

/** FiMic; web draws it at strokeWidth 1.8 in the Ask DiVA box. */
export function MicGlyph({
  color,
  size,
  strokeWidth = 2,
}: FeatherGlyphProps & { strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" stroke={color} {...stroke} strokeWidth={strokeWidth} />
      <Path d="M19 10v2a7 7 0 0 1-14 0v-2" stroke={color} {...stroke} strokeWidth={strokeWidth} />
      <Line x1="12" y1="19" x2="12" y2="23" stroke={color} {...stroke} strokeWidth={strokeWidth} />
      <Line x1="8" y1="23" x2="16" y2="23" stroke={color} {...stroke} strokeWidth={strokeWidth} />
    </Svg>
  );
}

/** FiEdit2 */
export function EditGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" stroke={color} {...stroke} />
    </Svg>
  );
}

/** FiX */
export function XGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Line x1="18" y1="6" x2="6" y2="18" stroke={color} {...stroke} />
      <Line x1="6" y1="6" x2="18" y2="18" stroke={color} {...stroke} />
    </Svg>
  );
}

/** FiMinus */
export function MinusGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Line x1="5" y1="12" x2="19" y2="12" stroke={color} {...stroke} />
    </Svg>
  );
}

/** FiPlus */
export function PlusGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Line x1="12" y1="5" x2="12" y2="19" stroke={color} {...stroke} />
      <Line x1="5" y1="12" x2="19" y2="12" stroke={color} {...stroke} />
    </Svg>
  );
}

/** FiRotateCcw */
export function UndoGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Polyline points="1 4 1 10 7 10" stroke={color} {...stroke} />
      <Path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" stroke={color} {...stroke} />
    </Svg>
  );
}

/** FiShare2: the recipe card's share button. */
export function ShareGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="18" cy="5" r="3" stroke={color} {...stroke} />
      <Circle cx="6" cy="12" r="3" stroke={color} {...stroke} />
      <Circle cx="18" cy="19" r="3" stroke={color} {...stroke} />
      <Line x1="8.59" y1="13.51" x2="15.42" y2="17.49" stroke={color} {...stroke} />
      <Line x1="15.41" y1="6.51" x2="8.59" y2="10.49" stroke={color} {...stroke} />
    </Svg>
  );
}

/** FiChevronDown; `weight` thickens the stroke (Feather's is 2). */
export function ChevronDownGlyph({ color, size, weight = 2 }: FeatherGlyphProps & { weight?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Polyline points="6 9 12 15 18 9" stroke={color} {...stroke} strokeWidth={weight} />
    </Svg>
  );
}

/** FiChevronRight; `weight` thickens the stroke (Feather's is 2). */
export function ChevronRightGlyph({ color, size, weight = 2 }: FeatherGlyphProps & { weight?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Polyline points="9 18 15 12 9 6" stroke={color} {...stroke} strokeWidth={weight} />
    </Svg>
  );
}

export function ArrowRightGlyph({ color, size, strokeWidth = 2 }: FeatherGlyphProps & { strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Line x1="5" y1="12" x2="19" y2="12" stroke={color} {...stroke} strokeWidth={strokeWidth} />
      <Polyline points="12 5 19 12 12 19" stroke={color} {...stroke} strokeWidth={strokeWidth} />
    </Svg>
  );
}

export function HeartOutlineFeatherGlyph({ color, size, strokeWidth = 2 }: FeatherGlyphProps & { strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
        stroke={color}
        {...stroke}
        strokeWidth={strokeWidth}
      />
    </Svg>
  );
}

export function SettingsGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="3" stroke={color} {...stroke} strokeWidth={2.25} />
      <Path
        d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"
        stroke={color}
        {...stroke}
        strokeWidth={2.25}
      />
    </Svg>
  );
}

export function ShoppingBagGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" stroke={color} {...stroke} strokeWidth={1.75} />
      <Line x1="3" y1="6" x2="21" y2="6" stroke={color} {...stroke} strokeWidth={1.75} />
      <Path d="M16 10a4 4 0 0 1-8 0" stroke={color} {...stroke} strokeWidth={1.75} />
    </Svg>
  );
}

export function MessageCircleGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"
        stroke={color}
        {...stroke}
      />
    </Svg>
  );
}

export function TruckGlyph({ color, size }: FeatherGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="1" y="3" width="15" height="13" stroke={color} {...stroke} />
      <Polygon points="16 8 20 8 23 11 23 16 16 16 16 8" stroke={color} {...stroke} />
      <Circle cx="5.5" cy="18.5" r="2.5" stroke={color} {...stroke} />
      <Circle cx="18.5" cy="18.5" r="2.5" stroke={color} {...stroke} />
    </Svg>
  );
}
