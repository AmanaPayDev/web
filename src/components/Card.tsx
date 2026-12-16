import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

/** Flat white surface with a 1 px line border and 12 px radius. */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-card border border-line bg-white p-md', className)} {...rest} />;
}
