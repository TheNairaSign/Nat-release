import type { FeatureFlags } from '@/shared/ports/feature-flags';

export const defaultFlags: Record<string, boolean> = {
  guestWhere: true,
  // Prices, tiers, top-ups and purchase history. Off on iOS (AppProviders): App Review
  // turns down plans that can't be bought, and any sold there need In-App Purchase.
  paidPlans: true,
  // The seven-tap unlock and what it shows (Friends). Off in store builds
  // (AppProviders): Apple doesn't allow hidden features.
  developerMode: true,
};

export function createFeatureFlags(
  overrides: Record<string, boolean> = {},
): FeatureFlags {
  const flags = { ...defaultFlags, ...overrides };
  return { isEnabled: (flag) => flags[flag] === true };
}
