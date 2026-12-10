import { usePathname } from 'expo-router';
import { useEffect } from 'react';

import { usePorts } from '@/shared/hooks/use-ports';

/** Counts each screen opened (Admin → Data → NatCycle). Renders nothing. */
export function ScreenTracking() {
  const pathname = usePathname();
  const { analytics } = usePorts();
  useEffect(() => {
    analytics.screen(pathname);
  }, [analytics, pathname]);
  return null;
}
