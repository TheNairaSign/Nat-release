import { parseDivaCards, type SavedDivaCard } from '@/core/ai';
import { parseBinTips, type SavedBinTip } from '@/core/town';
import { unwrapDataObject } from '@/shared/api/unwrap';
import type { HttpClient } from '@/shared/ports/http';

export type SavedItems = { cards: SavedDivaCard[]; tips: SavedBinTip[] };

export async function fetchAccountSavedItems(http: HttpClient): Promise<SavedItems> {
  const response = await http.request({ path: '/profile', method: 'GET' });
  if (response.status < 200 || response.status >= 300) return { cards: [], tips: [] };
  const body = response.body as Record<string, unknown> | null;
  const user = (body && 'data' in body ? unwrapDataObject(body) : body) as Record<string, unknown> | null;
  return { cards: parseDivaCards(user?.savedDivaCards), tips: parseBinTips(user?.savedBinTips) };
}

export async function saveAccountDivaCards(http: HttpClient, cards: SavedDivaCard[]): Promise<boolean> {
  const response = await http.request({ path: '/profile/diva-cards', method: 'PUT', body: { cards } });
  return response.status >= 200 && response.status < 300;
}
