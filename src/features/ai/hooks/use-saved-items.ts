import { DEVICE_DIVA_CARDS_KEY, parseDivaCards, type SavedDivaCard } from '@/core/ai';
import { DEVICE_BIN_TIPS_KEY, parseBinTips, type SavedBinTip } from '@/core/town';
import { useQuery, useQueryClient } from '@/shared/api';
import { saveAccountBinTips } from '@/shared/api/my-town';
import { usePorts } from '@/shared/hooks/use-ports';

import { fetchAccountSavedItems, saveAccountDivaCards, type SavedItems } from '../api/saved-items-api';

const EMPTY: SavedItems = { cards: [], tips: [] };

export const savedItemsQueryKey = (signedIn: boolean) => ['saved-items', signedIn ? 'account' : 'device'] as const;

export function useSavedItems(signedIn: boolean, enabled = true) {
  const { http, kv } = usePorts();
  const queryClient = useQueryClient();
  const key = savedItemsQueryKey(signedIn);
  const query = useQuery({
    queryKey: key,
    enabled,
    queryFn: async (): Promise<SavedItems> => {
      if (signedIn) return fetchAccountSavedItems(http);
      const [cards, tips] = await Promise.all([
        kv.get<unknown>(DEVICE_DIVA_CARDS_KEY).catch(() => null),
        kv.get<unknown>(DEVICE_BIN_TIPS_KEY).catch(() => null),
      ]);
      return { cards: parseDivaCards(cards), tips: parseBinTips(tips) };
    },
  });
  const items = query.data ?? EMPTY;

  async function update(next: SavedItems, save: () => Promise<boolean>): Promise<boolean> {
    const before = queryClient.getQueryData<SavedItems>(key) ?? EMPTY;
    queryClient.setQueryData<SavedItems>(key, next);
    const ok = await save().catch(() => false);
    if (!ok) queryClient.setQueryData<SavedItems>(key, before);
    return ok;
  }

  function setCards(cards: SavedDivaCard[]): Promise<boolean> {
    const next = { ...(queryClient.getQueryData<SavedItems>(key) ?? items), cards };
    return update(next, () =>
      signedIn ? saveAccountDivaCards(http, cards) : kv.set(DEVICE_DIVA_CARDS_KEY, cards).then(() => true),
    );
  }

  function setTips(tips: SavedBinTip[]): Promise<boolean> {
    const next = { ...(queryClient.getQueryData<SavedItems>(key) ?? items), tips };
    return update(next, () =>
      signedIn ? saveAccountBinTips(http, tips) : kv.set(DEVICE_BIN_TIPS_KEY, tips).then(() => true),
    );
  }

  return { cards: items.cards, tips: items.tips, setCards, setTips };
}
