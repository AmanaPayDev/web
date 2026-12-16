import { CircleAlert, Info, ShieldAlert, ShieldCheck, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type NoticeTone = 'info' | 'verified' | 'caution' | 'fraud' | 'neutral';

const tones: Record<NoticeTone, { box: string; title: string; icon: LucideIcon }> = {
  info: { box: 'border-info-bg bg-info-bg', title: 'text-info', icon: Info },
  verified: { box: 'border-verified-bg bg-verified-bg', title: 'text-verified', icon: ShieldCheck },
  caution: { box: 'border-caution-bg bg-caution-bg', title: 'text-caution', icon: CircleAlert },
  fraud: { box: 'border-fraud-border bg-fraud-bg', title: 'text-fraud', icon: ShieldAlert },
  neutral: { box: 'border-line bg-tint', title: 'text-ink', icon: Info },
};

interface NoticeProps {
  tone?: NoticeTone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
  /** Announce to screen readers when it appears. */
  live?: boolean;
}

/** A calm status card: always icon + words + colour, never colour alone. Body text stays ink. */
export function Notice({ tone = 'info', title, children, action, className, live }: NoticeProps) {
  const style = tones[tone];
  const Icon = style.icon;
  return (
    <div
      className={cn('flex gap-sm rounded-card border p-sm', style.box, className)}
      role={live ? (tone === 'fraud' || tone === 'caution' ? 'alert' : 'status') : undefined}
    >
      <Icon aria-hidden className={cn('mt-0.5 h-5 w-5 shrink-0', style.title)} strokeWidth={1.75} />
      <div className="flex min-w-0 flex-col gap-1 text-small text-ink">
        {title && <p className={cn('font-medium', style.title)}>{title}</p>}
        {children && <div>{children}</div>}
        {action && <div className="mt-xs">{action}</div>}
      </div>
    </div>
  );
}
