import { Redirect, useLocalSearchParams } from 'expo-router';

import { FriendChatScreen } from '@/features/friends';
import { useDeveloperMode } from '@/shared/hooks/use-developer-mode';

export default function FriendChatRoute() {
  const { shareId } = useLocalSearchParams<{ shareId?: string | string[] }>();
  // As the Friends page: a push or a link can't open it in a store build.
  const { available } = useDeveloperMode();
  if (!available) return <Redirect href="/home" />;
  return <FriendChatScreen shareId={(Array.isArray(shareId) ? shareId[0] : shareId) ?? ''} />;
}
