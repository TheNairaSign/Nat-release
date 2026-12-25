export const PROFILE_APP_VERSION = '1.0.1';
export const THINGSMATCH_APP_URL = 'https://thingsmatch.com/app';

export const PROFILE_ACTIVITY = [
  {
    id: 'dropoffs',
    title: 'My Drop-offs',
    subtitle: 'View your recycling history',
    href: '/dropoff/all',
    highlight: false,
    icon: 'search',
  },
  {
    id: 'grocery',
    title: 'My Grocery',
    subtitle: 'Your scans, expiry dates and reminders',
    href: '/grocery/history',
    highlight: false,
    icon: 'basket',
  },
  {
    id: 'impact',
    title: 'Green Profile',
    subtitle: 'Your environmental impact',
    href: '/impact',
    highlight: true,
    icon: 'bolt',
  },
  {
    id: 'campaigns',
    title: 'Events',
    subtitle: 'Upcoming events near you',
    href: '/campaigns',
    highlight: true,
    icon: 'bullhorn',
  },
  {
    id: 'saved-places',
    title: 'My Places',
    subtitle: "Locations and events you've saved",
    href: '/saved-places',
    highlight: false,
    icon: 'pin',
  },
] as const;

export function displayName(firstName?: string, lastName?: string): string {
  return [firstName, lastName].filter(Boolean).join(' ').trim() || 'Member';
}

export function cuSaved(carbonUnits?: number): string {
  return `${(carbonUnits || 0).toFixed(1)} CU`;
}

export function avatarFallbackUrl(name: string): string {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&size=200&background=random&color=fff&rounded=true`;
}

export const IMPACT_MEASUREMENTS = [
  { id: 'trees', label: 'Trees Planted' },
  { id: 'carbon', label: 'Carbon Footprint' },
  { id: 'water', label: 'Water Footprint' },
  { id: 'birds', label: 'Birds Saved' },
] as const;

export const DELETE_ACCOUNT_WORD = 'DELETE';

export const DELETE_ACCOUNT_GONE = [
  'Your profile, sign-in and saved places',
  'Your grocery list, scans and DiVA chats',
  'Your friends, shares and messages',
  'Your curbside posts and event sign-ups',
] as const;

export function isDeleteConfirmed(typed: string): boolean {
  return typed.trim().toUpperCase() === DELETE_ACCOUNT_WORD;
}
