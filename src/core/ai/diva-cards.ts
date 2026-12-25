import { ruleMatches } from '../town/town';
import type { DiversionGuidance } from './extras';

export type SavedDivaCard = {
  key: string;
  town?: string;
  item: string;
  summary: string;
  steps: string[];
  caution?: string;
  material?: string;
  savedAt: string;
};

export const DEVICE_DIVA_CARDS_KEY = 'natcycle:saved-diva-cards';

export function divaCardKey(guidance: Pick<DiversionGuidance, 'town' | 'item' | 'material'>): string {
  return `${guidance.town ?? ''}|${guidance.item}|${guidance.material ?? ''}`.toLowerCase().slice(0, 200);
}

export function toSavedCard(guidance: DiversionGuidance, now: Date = new Date()): SavedDivaCard {
  return {
    key: divaCardKey(guidance),
    ...(guidance.town ? { town: guidance.town } : {}),
    item: guidance.item,
    summary: guidance.summary,
    steps: guidance.steps.slice(0, 12),
    ...(guidance.caution ? { caution: guidance.caution } : {}),
    ...(guidance.material ? { material: guidance.material } : {}),
    savedAt: now.toISOString(),
  };
}

export function hasCard(cards: SavedDivaCard[], key: string): boolean {
  return cards.some((c) => c.key === key);
}

export function toggledCards(cards: SavedDivaCard[], card: SavedDivaCard): SavedDivaCard[] {
  return hasCard(cards, card.key)
    ? cards.filter((c) => c.key !== card.key)
    : [card, ...cards].slice(0, 100);
}

const str = (v: unknown) => (typeof v === 'string' ? v : '');

export function parseDivaCards(raw: unknown): SavedDivaCard[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((row): SavedDivaCard[] => {
    if (!row || typeof row !== 'object') return [];
    const c = row as Record<string, unknown>;
    const key = str(c.key);
    const item = str(c.item);
    if (!key || !item) return [];
    return [
      {
        key,
        item,
        summary: str(c.summary),
        steps: Array.isArray(c.steps) ? c.steps.filter((s): s is string => typeof s === 'string') : [],
        savedAt: str(c.savedAt) || new Date(0).toISOString(),
        ...(str(c.town) ? { town: str(c.town) } : {}),
        ...(str(c.caution) ? { caution: str(c.caution) } : {}),
        ...(str(c.material) ? { material: str(c.material) } : {}),
      },
    ];
  });
}

type ContextRule = { material?: unknown; shapes?: unknown };

const asRules = (list: unknown) =>
  (Array.isArray(list) ? (list as ContextRule[]) : [])
    .filter((r) => typeof r?.material === 'string' && r.material.trim())
    .map((r) => ({
      material: r.material as string,
      shapes: Array.isArray(r.shapes) ? r.shapes.filter((s): s is string => typeof s === 'string') : [],
    }));

export function guidanceTown(
  guidance: DiversionGuidance,
  answer: string,
  context: Record<string, unknown> | undefined,
): string | null {
  const town = context?.town as { name?: unknown; bins?: unknown } | undefined;
  const name = typeof town?.name === 'string' ? town.name.trim() : '';
  const bins = town?.bins;
  if (!name || !Array.isArray(bins)) return null;
  const said = `${answer} ${guidance.summary}`.toLowerCase();
  for (const bin of bins as { name?: unknown; takes?: unknown; not?: unknown }[]) {
    const rules = [...asRules(bin?.takes), ...asRules(bin?.not)];
    if (rules.some((rule) => ruleMatches(rule, guidance.material, guidance.item))) return name;
    const binName = typeof bin?.name === 'string' ? bin.name.trim().toLowerCase() : '';
    if (binName.length >= 3 && said.includes(binName)) return name;
  }
  return null;
}
