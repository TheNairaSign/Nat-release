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
  materials: TownBinMaterial[];
};

export type MyTown = {
  id: string;
  name: string;
  logo: string | null;
  bins: TownBin[];
  notes: string;
};

export type TownListing = {
  id: string;
  name: string;
  logo: string | null;
  hasBins: boolean;
  latitude: number | null;
  longitude: number | null;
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
