import { LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useLogout, useMe } from '@/api/hooks';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { LanguageRadioGroup } from '@/components/LanguageSwitcher';
import { PageHeader } from '@/components/PageHeader';
import { formatPhoneLocal } from '@/lib/phone';

export function SettingsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const me = useMe().data;
  const logout = useLogout();

  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-lg">
      <PageHeader title={t('settings.title')} />

      {me && (
        <Card className="flex flex-col gap-sm">
          <h2 className="text-h3 font-medium text-ink">{t('settings.account')}</h2>
          <dl className="grid gap-sm sm:grid-cols-2">
            {me.display_name && (
              <div>
                <dt className="text-small text-slate">{t('settings.name')}</dt>
                <dd className="text-body text-ink">{me.display_name}</dd>
              </div>
            )}
            <div>
              <dt className="text-small text-slate">{t('settings.phone')}</dt>
              <dd className="text-body text-ink">
                <bdi dir="ltr" className="font-mono">
                  {formatPhoneLocal(me.phone)}
                </bdi>
              </dd>
            </div>
          </dl>
        </Card>
      )}

      <Card className="flex flex-col gap-sm">
        <h2 className="text-h3 font-medium text-ink">{t('settings.language.title')}</h2>
        <p className="text-small text-slate">{t('settings.language.description')}</p>
        <LanguageRadioGroup />
      </Card>

      <Card className="flex flex-col gap-sm">
        <h2 className="text-h3 font-medium text-ink">{t('settings.logout.title')}</h2>
        <p className="text-small text-slate">{t('settings.logout.description')}</p>
        <Button
          variant="secondary"
          className="self-start"
          loading={logout.isPending}
          icon={<LogOut aria-hidden className="h-5 w-5 rtl:-scale-x-100" strokeWidth={1.75} />}
          onClick={() => logout.mutate(undefined, { onSettled: () => void navigate('/sign-in', { replace: true }) })}
        >
          {t('settings.logout.button')}
        </Button>
      </Card>
    </div>
  );
}
