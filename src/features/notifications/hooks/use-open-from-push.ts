import { useEffect } from 'react';

import { pushRoute } from '@/core/notifications';
import { usePorts } from '@/shared/hooks/use-ports';

export function useOpenFromPush(enabled: boolean) {
  const { notifications, navigation, analytics } = usePorts();
  useEffect(() => {
    if (!enabled) return;
    return notifications.onOpened((data) => {
      const route = pushRoute(data);
      analytics.track('push_open', { type: typeof data.type === 'string' ? data.type : 'unknown', route: route ?? '' });
      if (route) navigation.navigate(route);
    });
  }, [enabled, notifications, navigation, analytics]);
}
