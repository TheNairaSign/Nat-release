export type TownBinMaterial = {
  material: string;
  shapes?: string[];
  instruction?: string;
  accepted?: boolean;
};

export type TownBin = {
  _id: string;
  name: string;
  color: string;
  photoUrl: string | null;
  materials: TownBinMaterial[];
};

export type MyTown = {
  id: string;
  name: string;
  logo: string | null;
  bins: TownBin[];
  notes: string;
  verified?: boolean;
};

export type TownListing = {
  id: string;
  name: string;
  logo: string | null;
  hasBins: boolean;
  latitude: number | null;
  longitude: number | null;
  verified?: boolean;
};

export const NEARBY_KM = 25;

export function kmBetween(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad;
  const dLng = (bLng - aLng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export function pickMyTown(
  towns: TownListing[],
  chosenId: string | null,
  here: { latitude: number; longitude: number } | null,
): TownListing | null {
  if (chosenId) return towns.find((t) => t.id === chosenId) ?? null;
  if (!here) return null;
  const near = towns
    .filter((t) => t.hasBins && t.latitude !== null && t.longitude !== null)
    .map((t) => ({ t, d: kmBetween(here.latitude, here.longitude, t.latitude!, t.longitude!) }))
    .filter((x) => x.d <= NEARBY_KM)
    .sort((a, b) => a.d - b.d);
  return near[0]?.t ?? null;
}

export function instructionSteps(instruction?: string): string[] {
  if (!instruction) return [];
  return instruction
    .split(/\n+|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const forDiva = (m: TownBinMaterial) => ({
  material: m.material,
  ...(m.shapes?.length ? { shapes: m.shapes } : {}),
  ...(m.instruction?.trim() ? { instruction: m.instruction.trim() } : {}),
});

export function townContext(town: MyTown): Record<string, unknown> {
  return {
    town: {
      id: town.id,
      name: town.name,
      ...(town.notes ? { notes: town.notes } : {}),
      bins: town.bins.map((bin) => ({
        name: bin.name,
        takes: bin.materials.filter((m) => m.accepted !== false).map(forDiva),
        not: bin.materials.filter((m) => m.accepted === false).map(forDiva),
      })),
    },
  };
}

export type SavedBinTip = { town: string; bin: string; material: string; instruction: string };

export const DEVICE_BIN_TIPS_KEY = 'natcycle:saved-bin-tips';

const tipKey = (t: SavedBinTip) => `${t.town}|${t.bin}|${t.material}`.toLowerCase();

export function hasTip(tips: SavedBinTip[], tip: SavedBinTip): boolean {
  return tips.some((t) => tipKey(t) === tipKey(tip));
}

export function toggledTips(tips: SavedBinTip[], tip: SavedBinTip): SavedBinTip[] {
  return hasTip(tips, tip)
    ? tips.filter((t) => tipKey(t) !== tipKey(tip))
    : [tip, ...tips].slice(0, 50);
}

export function parseBinTips(raw: unknown): SavedBinTip[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((row): SavedBinTip[] => {
    if (!row || typeof row !== 'object') return [];
    const t = row as Partial<Record<keyof SavedBinTip, unknown>>;
    return typeof t.town === 'string' && typeof t.bin === 'string' && typeof t.material === 'string'
      ? [{ town: t.town, bin: t.bin, material: t.material, instruction: typeof t.instruction === 'string' ? t.instruction : '' }]
      : [];
  });
}

export function townTitleSize(name: string): { fontSize: number; lineHeight: number } {
  const n = name.length;
  if (n > 13) return { fontSize: 22, lineHeight: 30 };
  if (n > 9) return { fontSize: 25, lineHeight: 34 };
  return { fontSize: 30, lineHeight: 36 };
}

const SAME_AS: Record<string, string[]> = {
  plastic: ['plastic', 'plastics', 'plastic bottle', 'bottles'],
  paper: ['paper', 'papers', 'newspaper', 'magazines', 'books', 'mail'],
  cardboard: ['cardboard', 'carton', 'cartons', 'boxes', 'paper'],
  glass: ['glass', 'jars', 'glass bottle'],
  metal: ['metal', 'metals', 'cans', 'aluminium', 'aluminum', 'tin', 'steel', 'scrap metal'],
  wood: ['wood', 'lumber', 'yard waste', 'brush'],
  fabric: ['fabric', 'fabrics', 'textile', 'textiles', 'clothing', 'clothes'],
  electronics: ['electronics', 'e-waste', 'ewaste', 'batteries'],
  rubber: ['rubber', 'tires', 'tyres'],
  ceramic: ['ceramic', 'ceramics'],
  food: ['organics', 'organic', 'food', 'food scraps', 'compost', 'yard waste'],
  organic: ['organics', 'organic', 'food', 'food scraps', 'compost'],
};

const CATCH_ALL = /^(others?|trash|general|general waste|landfill|garbage|rubbish|everything else)$/i;

const norm = (s: string) => s.trim().toLowerCase().replace(/s$/, '');

const isCatchAll = (rule: TownBinMaterial) => CATCH_ALL.test(rule.material.trim());

export function ruleMatches(rule: TownBinMaterial, material: string | null, label: string): boolean {
  const ruleWord = norm(rule.material);
  if (!ruleWord || isCatchAll(rule)) return false;
  const words = material ? (SAME_AS[material.toLowerCase()] ?? [material]) : [];
  if (words.some((w) => norm(w) === ruleWord)) return true;
  const name = label.toLowerCase();
  return Boolean(
    name && (name.includes(ruleWord) || (rule.shapes ?? []).some((s) => s && name.includes(s.toLowerCase()))),
  );
}

export function binFor(material: string | null, label: string, bins: TownBin[]): TownBin | null {
  for (const bin of bins) {
    const rule = bin.materials.find((r) => ruleMatches(r, material, label));
    if (rule) return rule.accepted === false ? null : bin;
  }
  for (const bin of bins) {
    if (bin.materials.some((r) => isCatchAll(r) && r.accepted !== false)) return bin;
  }
  return null;
}

export function itemInstruction(material: string | null, label: string, bins: TownBin[]): string {
  for (const bin of bins) {
    const rule = bin.materials.find((r) => ruleMatches(r, material, label));
    if (rule) return rule.accepted === false ? '' : (rule.instruction?.trim() ?? '');
  }
  for (const bin of bins) {
    const rule = bin.materials.find((r) => isCatchAll(r) && r.accepted !== false);
    if (rule) return rule.instruction?.trim() ?? '';
  }
  return '';
}

export type SortedBin<T> = { bin: TownBin | null; items: T[] };

export function sortIntoBins<T extends { material: string | null; label: string }>(
  items: T[],
  bins: TownBin[],
): SortedBin<T>[] {
  const groups = new Map<string, SortedBin<T>>();
  for (const bin of bins) groups.set(bin._id, { bin, items: [] });
  const rejected: SortedBin<T> = { bin: null, items: [] };
  for (const item of items) {
    const bin = binFor(item.material, item.label, bins);
    if (bin) groups.get(bin._id)!.items.push(item);
    else rejected.items.push(item);
  }
  return [...groups.values(), rejected].filter((g) => g.items.length > 0);
}

export function binTint(hex: string, alpha: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return `rgba(0,0,0,${alpha})`;
  const n = parseInt(m[1]!, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

const sameMaterial = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function binTakingMaterial(bins: TownBin[], material: string): { bin: TownBin; instruction: string } | null {
  for (const bin of bins) {
    const row = bin.materials.find((m) => sameMaterial(m.material, material) && m.accepted !== false);
    if (row) return { bin, instruction: row.instruction?.trim() ?? '' };
  }
  return null;
}

export function chipTextColor(hex: string): string {
  const raw = String(hex || '').replace('#', '').trim();
  if (raw.length !== 3 && raw.length !== 6) return '#ffffff';
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
  if ([r, g, b].some((n) => Number.isNaN(n))) return '#ffffff';
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? '#1A1A1A' : '#ffffff';
}
