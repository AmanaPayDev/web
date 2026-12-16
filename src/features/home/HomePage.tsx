import { ArrowRight, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useMe, useRecentTransactions } from '@/api/hooks';
import type { Me } from '@/api/types';
import { Amount } from '@/components/Amount';
import { ButtonLink } from '@/components/Button';
import { Card } from '@/components/Card';
import { DirectionalIcon } from '@/components/DirectionalIcon';
import { EmptyState } from '@/components/EmptyState';
import { Notice } from '@/components/Notice';
import { ProgressMeter } from '@/components/ProgressMeter';
import { Spinner } from '@/components/Spinner';
import { TransactionRow } from '@/components/TransactionRow';
import { useLanguage } from '@/i18n/useLanguage';
import { formatAmount, isolate } from '@/lib/money';

export function HomePage() {
  const { t } = useTranslation();
  // RequireAuth guarantees /me is loaded.
  const me = useMe().data as Me;
  const firstName = me.display_name?.split(' ')[0];

  return (
    <div className="flex flex-col gap-lg">
      <h1 className="text-h2 font-semibold text-ink md:text-h1">
        {firstName ? t('home.greeting', { name: firstName }) : t('home.greetingNoName')}
      </h1>

      <div className="grid gap-md lg:grid-cols-[3fr_2fr]">
        {/* Balance: the one dark surface of the page, with the screen's single gold CTA. */}
        <section aria-labelledby="balance-label" className="on-dark relative overflow-hidden rounded-card bg-amana p-md text-offwhite md:p-lg">
          <div className="zellige pointer-events-none absolute inset-0" aria-hidden />
          <div className="relative flex flex-col gap-md">
            <div className="flex flex-col gap-xs">
              <h2 id="balance-label" className="text-small font-medium text-offwhite">
                {t('home.balanceLabel')}
              </h2>
              <p className="text-h1 font-medium text-offwhite md:text-display" data-testid="balance">
                <Amount value={me.wallet.balance} />
              </p>
            </div>
            <ButtonLink to="/send" variant="gold" icon={<Send aria-hidden className="h-5 w-5 rtl:-scale-x-100" strokeWidth={1.75} />} className="self-start px-lg">
              {t('home.send')}
            </ButtonLink>
          </div>
        </section>

        <LimitsCard me={me} />
      </div>

      <RecentActivity />
    </div>
  );
}

function LimitsCard({ me }: { me: Me }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { limits, wallet } = me;
  const usedOf = (used: number, limit: number) =>
    t('home.limits.usedOf', { used: isolate(formatAmount(used, language)), limit: isolate(formatAmount(limit, language)) });

  return (
    <Card className="flex flex-col gap-md">
      <h2 className="text-h3 font-medium text-ink">{t('home.limits.title')}</h2>
      <ProgressMeter
        label={t('home.limits.dailyOutflow')}
        value={limits.daily_outflow_used}
        max={limits.daily_outflow_limit}
        valueText={usedOf(limits.daily_outflow_used, limits.daily_outflow_limit)}
        ariaValueText={usedOf(limits.daily_outflow_used, limits.daily_outflow_limit)}
      />
      <ProgressMeter
        label={t('home.limits.balanceCeiling')}
        value={wallet.balance}
        max={limits.balance_ceiling}
        valueText={usedOf(wallet.balance, limits.balance_ceiling)}
        ariaValueText={usedOf(wallet.balance, limits.balance_ceiling)}
      />
    </Card>
  );
}

function RecentActivity() {
  const { t } = useTranslation();
  const recent = useRecentTransactions(5);

  return (
    <Card className="flex flex-col gap-xs">
      <div className="flex items-center justify-between gap-sm">
        <h2 className="text-h3 font-medium text-ink">{t('home.recent.title')}</h2>
        <Link to="/history" className="inline-flex min-h-touch items-center gap-1 rounded px-xs text-small font-medium text-action hover:underline">
          {t('home.recent.seeAll')}
          <DirectionalIcon icon={ArrowRight} className="h-4 w-4" />
        </Link>
      </div>
      {recent.isPending && <Spinner />}
      {recent.isError && <Notice tone="neutral" title={t('common.loadError')} />}
      {recent.data && recent.data.items.length === 0 && (
        <EmptyState title={t('home.recent.empty')}>{t('home.recent.emptyHint')}</EmptyState>
      )}
      {recent.data && recent.data.items.length > 0 && (
        <ul className="divide-y divide-line">
          {recent.data.items.map((tx) => (
            <TransactionRow key={tx.id} transaction={tx} />
          ))}
        </ul>
      )}
    </Card>
  );
}
