import { Wallet } from 'lucide-react';
import type { ReactNode } from 'react';

/** Empty state framed by the signature arch shape. */
export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-sm py-lg text-center">
      <div className="flex h-24 w-20 items-end justify-center rounded-arch bg-tint pb-sm">
        <Wallet aria-hidden className="h-8 w-8 text-gold-text" strokeWidth={1.5} />
      </div>
      <p className="text-body font-medium text-ink">{title}</p>
      {children && <p className="max-w-form text-small text-slate">{children}</p>}
    </div>
  );
}
