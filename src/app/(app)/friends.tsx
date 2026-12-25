import { Redirect } from 'expo-router';

import { FriendsScreen } from '@/features/friends';
import { useDeveloperMode } from '@/shared/hooks/use-developer-mode';

export default function FriendsRoute() {
  // A link can't open it either where developer mode doesn't exist (store builds).
  const { available } = useDeveloperMode();
  return available ? <FriendsScreen /> : <Redirect href="/home" />;
}
