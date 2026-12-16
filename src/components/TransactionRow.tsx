import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Transaction } from '@/api/types';
import { useLanguage } from '@/i18n/useLanguage';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/dates';
import { Amount } from './Amount';
import { DirectionalIcon } from './DirectionalIcon';
import { StatusBadge } from './StatusBadge';

/** One transaction: direction + sign, counterparty, status (icon + word) and date, always. */
export function TransactionRow({ transaction }: { transaction: Transaction }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const outgoing = transaction.direction === 'OUT';
  const name = transaction.counterparty?.display_name || t('transactions.unknownCounterparty');
  const phone = transaction.counterparty?.phone_masked;

  return (
    <li className="flex items-center gap-sm py-sm" data-testid="transaction-row">
      <span
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
          outgoing ? 'bg-ivory text-ink' : 'bg-tint text-action',
        )}
      >
        <DirectionalIcon icon={outgoing ? ArrowUpRight : ArrowDownLeft} className="h-5 w-5" />
        <span className="sr-only">{t(`transactions.direction.${transaction.direction}`)}</span>
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="truncate text-body font-medium text-ink">
          {outgoing ? t('transactions.sentTo', { name }) : t('transactions.receivedFrom', { name })}
        </p>
        <p className="flex flex-wrap items-center gap-x-sm gap-y-0.5 text-caption text-slate">
          <time dateTime={transaction.created_at}>{formatDateTime(transaction.created_at, language)}</time>
          {phone && (
            <bdi dir="ltr" className="font-mono">
              {phone}
            </bdi>
          )}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-0.5">
        <Amount
          value={transaction.amount}
          direction={transaction.direction}
          className={cn(
            'text-body font-medium',
            transaction.status === 'FAILED' ? 'text-slate line-through' : outgoing ? 'text-ink' : 'text-action',
          )}
        />
        <StatusBadge status={transaction.status} />
      </div>
    </li>
  );
}
