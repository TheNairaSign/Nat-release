import { useEffect } from 'react';

import { pushRoute } from '@/core/notifications';
import { usePorts } from '@/shared/hooks/use-ports';

export function useOpenFromPush(enabled: boolean) {
  const { notifications, navigation } = usePorts();
  useEffect(() => {
    if (!enabled) return;
    return notifications.onOpened((data) => {
      const route = pushRoute(data);
      if (route) navigation.navigate(route);
    });
  }, [enabled, notifications, navigation]);
}
