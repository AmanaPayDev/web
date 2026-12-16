import { useTranslation } from 'react-i18next';
import { useTransactionPages } from '@/api/hooks';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { PageLoader } from '@/components/Spinner';
import { TransactionRow } from '@/components/TransactionRow';

export function HistoryPage() {
  const { t } = useTranslation();
  const pages = useTransactionPages(20);
  const items = pages.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-lg">
      <PageHeader title={t('history.title')} subtitle={t('history.subtitle')} />
      {pages.isPending && <PageLoader />}
      {pages.isError && (
        <Notice tone="neutral" title={t('common.loadError')} action={<Button variant="secondary" onClick={() => void pages.refetch()}>{t('common.retry')}</Button>} />
      )}
      {pages.data && (
        <Card className="py-xs">
          {items.length === 0 ? (
            <EmptyState title={t('history.empty')}>{t('history.emptyHint')}</EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {items.map((tx) => (
                <TransactionRow key={tx.id} transaction={tx} />
              ))}
            </ul>
          )}
        </Card>
      )}
      {pages.hasNextPage && (
        <Button variant="secondary" onClick={() => void pages.fetchNextPage()} loading={pages.isFetchingNextPage} className="self-center">
          {t('history.loadMore')}
        </Button>
      )}
      {pages.data && !pages.hasNextPage && items.length > 0 && (
        <p className="text-center text-small text-slate">{t('history.end')}</p>
      )}
    </div>
  );
}
