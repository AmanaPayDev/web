import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex max-w-form flex-col gap-lg px-sm py-2xl">
      <PageHeader title={t('notFound.title')} subtitle={t('notFound.body')} />
      <ButtonLink to="/" className="self-start">
        {t('common.backHome')}
      </ButtonLink>
    </div>
  );
}
