import type { Me } from '@/api/types';

/** Where a signed-in user must go next, or null when the account is ready. */
export function onboardingPath(me: Me): string | null {
  if (!me.has_pin) return '/onboarding/pin';
  if (me.kyc_level < 1) return '/onboarding/kyc';
  return null;
}
