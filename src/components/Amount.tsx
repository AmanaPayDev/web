import { useLanguage } from '@/i18n/useLanguage';
import { cn } from '@/lib/cn';
import { formatAmount, formatSignedAmount, type Direction } from '@/lib/money';

interface AmountProps {
  /** Integer centimes. */
  value: number;
  /** When set, shows "−" for OUT and "+" for IN. */
  direction?: Direction;
  className?: string;
}

/**
 * An amount, in IBM Plex Mono with tabular figures, inside a bidi isolate (<bdi>) so it renders as
 * one unit in RTL text. Numbers and amounts are never mirrored.
 */
export function Amount({ value, direction, className }: AmountProps) {
  const language = useLanguage();
  const text = direction ? formatSignedAmount(value, direction, language) : formatAmount(value, language);
  return (
    <bdi dir={language === 'ar' ? 'rtl' : 'ltr'} className={cn('whitespace-nowrap font-mono tabular-nums', className)}>
      {text}
    </bdi>
  );
}
