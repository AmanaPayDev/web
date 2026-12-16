import type { LucideIcon, LucideProps } from 'lucide-react';
import { cn } from '@/lib/cn';

/** An icon that carries direction (arrows, chevrons): mirrored in RTL. */
export function DirectionalIcon({ icon: Icon, className, ...rest }: LucideProps & { icon: LucideIcon }) {
  return <Icon aria-hidden className={cn('rtl:-scale-x-100', className)} strokeWidth={1.75} {...rest} />;
}
