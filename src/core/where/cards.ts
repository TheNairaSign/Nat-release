import type { MapPanelFocus } from './where';

export const BASIC_PANEL_ORDER: MapPanelFocus[] = ['points', 'events'];
export const WHERE_PANEL_ORDER: MapPanelFocus[] = ['points', 'events', 'curbside'];
export const ADDED_TOWN_PANEL_ORDER: MapPanelFocus[] = ['points', 'events', 'municipal', 'curbside'];
export const DEVICE_CARD_ORDER_KEY = 'where-card-order';

const CARDS: MapPanelFocus[] = ['points', 'events', 'municipal', 'curbside'];

export function parseCardOrder(raw: unknown): MapPanelFocus[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((key): key is MapPanelFocus => CARDS.includes(key as MapPanelFocus));
}

export function applyCardOrder(base: MapPanelFocus[], saved: MapPanelFocus[]): MapPanelFocus[] {
  const kept = saved.filter((key, i) => base.includes(key) && saved.indexOf(key) === i);
  const rest = base.filter((key) => !kept.includes(key));
  const out = [...kept];
  for (const key of rest) {
    const at = base.indexOf(key);
    const before = base.slice(0, at).filter((k) => out.includes(k));
    const anchor = before.length ? out.indexOf(before[before.length - 1]!) + 1 : 0;
    out.splice(anchor, 0, key);
  }
  return out;
}

export function moveCard(order: MapPanelFocus[], from: number, to: number): MapPanelFocus[] {
  if (from === to || from < 0 || from >= order.length) return order;
  const next = [...order];
  const [card] = next.splice(from, 1);
  next.splice(Math.max(0, Math.min(to, next.length)), 0, card!);
  return next;
}

export function cardOrderToSave(order: MapPanelFocus[], base: MapPanelFocus[]): MapPanelFocus[] {
  return order.length === base.length && order.every((key, i) => key === base[i]) ? [] : order;
}
