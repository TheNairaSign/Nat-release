import { useLocalSearchParams } from 'expo-router';

import { FriendChatScreen } from '@/features/friends';

export default function FriendChatRoute() {
  const { shareId } = useLocalSearchParams<{ shareId?: string | string[] }>();
  return <FriendChatScreen shareId={(Array.isArray(shareId) ? shareId[0] : shareId) ?? ''} />;
}
