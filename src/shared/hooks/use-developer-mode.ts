import { useCallback, useEffect } from 'react';

import { usePorts } from '@/shared/hooks/use-ports';
import { create } from '@/shared/state';

/** Kept on the phone: experimental features (the friends network) show while it's on. */
export const DEVELOPER_MODE_KEY = 'developer-mode';

/** Taps on "App Version" that turn it on or off, as Android's own developer options. */
export const DEVELOPER_MODE_TAPS = 7;

type DeveloperModeState = { on: boolean | null; set: (on: boolean) => void };

const useStore = create<DeveloperModeState>((set) => ({
  on: null,
  set: (on) => set({ on }),
}));

/** For tests: forget what was read, so each starts from the store again. */
export function resetDeveloperMode() {
  useStore.setState({ on: null });
}

/**
 * Developer mode (Nov 25 meeting: the friends network is "experimental, developer mode
 * only"). Off until turned on from Profile; every screen sees the change at once.
 */
export function useDeveloperMode() {
  const { kv } = usePorts();
  const on = useStore((state) => state.on);
  const set = useStore((state) => state.set);

  useEffect(() => {
    if (on !== null) return;
    void kv
      .get<boolean>(DEVELOPER_MODE_KEY)
      .then((value) => set(value === true))
      .catch(() => set(false));
  }, [on, kv, set]);

  const setOn = useCallback(
    async (next: boolean) => {
      set(next);
      await kv.set(DEVELOPER_MODE_KEY, next).catch(() => undefined);
    },
    [kv, set],
  );

  return { on: on === true, setOn };
}
