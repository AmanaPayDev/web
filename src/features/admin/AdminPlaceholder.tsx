import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';

/** The staff area (/admin) is out of scope for this increment. */
export function AdminPlaceholder() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex max-w-form flex-col gap-lg px-sm py-2xl">
      <PageHeader title={t('admin.title')} />
      <Notice tone="info" title={t('admin.unavailable')} />
      <ButtonLink to="/" variant="secondary" className="self-start">
        {t('common.backHome')}
      </ButtonLink>
    </div>
  );
}
