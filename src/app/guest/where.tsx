import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { GuestSignInModal } from '@/features/auth';
import { linkKey, WhereScreen, type WhereSignInIntent } from '@/features/where';

function first(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function GuestWhere() {
  const params = useLocalSearchParams<{
    type?: string | string[];
    organization?: string | string[];
    locationId?: string | string[];
    materialType?: string | string[];
    focus?: string | string[];
    eventId?: string | string[];
  }>();
  const [lock, setLock] = useState<WhereSignInIntent | null>(null);

  return (
    <>
      <WhereScreen
        // A new link (DiVA's nearest drop-off) starts the map afresh; see the member route.
        key={linkKey(params)}
        guest
        type={first(params.type) ?? first(params.materialType)}
        organization={first(params.organization)}
        locationId={first(params.locationId)}
        initialFocus={first(params.focus)}
        eventId={first(params.eventId)}
        onRequireSignIn={(intent) => setLock(intent ?? 'record')}
      />
      <GuestSignInModal
        open={Boolean(lock)}
        onClose={() => setLock(null)}
        message={
          lock === 'reminder'
            ? 'Sign in to get event reminders.'
            : lock === 'curbside'
              ? 'Sign in to post to Curbside.'
              : 'Sign in to record your drop-off and earn Carbon Units.'
        }
      />
    </>
  );
}
