import { ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** Verified tint background, verified text and the shield icon (VISUAL_IDENTITY §8). */
export function VerifiedBadge({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-verified-bg px-xs py-0.5 text-caption font-medium text-verified">
      <ShieldCheck aria-hidden className="h-4 w-4" strokeWidth={1.75} />
      {label ?? t('badge.verified')}
    </span>
  );
}
