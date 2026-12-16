import { CircleX, Clock, Fingerprint, Scale, ShieldCheck, Undo2, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { TransactionStatus } from '@/api/types';
import { cn } from '@/lib/cn';

interface StatusStyle {
  icon: LucideIcon;
  className: string;
}

// Status is always icon + word + colour. Completed payments use the verified green with the shield.
// Failures stay neutral and calm: a failed payment is not an accusation.
const STYLES: Record<string, StatusStyle> = {
  COMPLETED: { icon: ShieldCheck, className: 'text-verified' },
  ON_HOLD: { icon: Clock, className: 'text-caution' },
  CHALLENGE_REQUIRED: { icon: Fingerprint, className: 'text-caution' },
  FAILED: { icon: CircleX, className: 'text-slate' },
  PENDING: { icon: Clock, className: 'text-slate' },
  AUTHORIZED: { icon: Clock, className: 'text-slate' },
  REVERSED: { icon: Undo2, className: 'text-slate' },
  DISPUTED: { icon: Scale, className: 'text-info' },
};

const FALLBACK: StatusStyle = { icon: Clock, className: 'text-slate' };

export function StatusBadge({ status }: { status: TransactionStatus }) {
  const { t } = useTranslation();
  const style = STYLES[status] ?? FALLBACK;
  const Icon = style.icon;
  const label = STYLES[status] ? t(`transactions.status.${status}`) : t('transactions.status.unknown');
  return (
    <span className={cn('inline-flex items-center gap-1 text-caption font-medium', style.className)}>
      <Icon aria-hidden className="h-4 w-4" strokeWidth={1.75} />
      {label}
    </span>
  );
}

