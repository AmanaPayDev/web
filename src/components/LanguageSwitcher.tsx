import { Languages } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { setLanguage } from '@/i18n';
import { useLanguage } from '@/i18n/useLanguage';
import { cn } from '@/lib/cn';
import { SUPPORTED_LANGUAGES, type Language } from '@/lib/locale';

/** Radio group of the three languages, each shown in its own name. Persisted on the device. */
export function LanguageRadioGroup() {
  const { t } = useTranslation();
  const current = useLanguage();
  const name = useId();
  return (
    <fieldset>
      <legend className="sr-only">{t('languages.label')}</legend>
      <div className="grid gap-xs sm:grid-cols-3">
        {SUPPORTED_LANGUAGES.map((lng) => (
          <label
            key={lng}
            className={cn(
              'flex min-h-touch cursor-pointer items-center gap-sm rounded border px-sm py-xs text-body has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-action',
              current === lng ? 'border-action bg-tint font-medium text-ink' : 'border-line bg-white text-ink',
            )}
          >
            <input
              type="radio"
              name={name}
              value={lng}
              checked={current === lng}
              onChange={() => void setLanguage(lng)}
              className="h-4 w-4 accent-action focus-visible:outline-none"
            />
            <span lang={lng} dir={lng === 'ar' ? 'rtl' : 'ltr'}>
              {t(`languages.${lng}`)}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Compact select for the sign-in screen (on a dark surface on desktop, light on mobile). */
export function LanguageSelect({ className, tone = 'light' }: { className?: string; tone?: 'light' | 'dark' }) {
  const { t } = useTranslation();
  const current = useLanguage();
  const id = useId();
  return (
    <div className={cn('flex items-center gap-xs', className)}>
      <Languages aria-hidden className={cn('h-5 w-5', tone === 'dark' ? 'text-offwhite/70' : 'text-slate')} strokeWidth={1.75} />
      <label htmlFor={id} className="sr-only">
        {t('languages.label')}
      </label>
      <select
        id={id}
        value={current}
        onChange={(e) => void setLanguage(e.target.value as Language)}
        className={cn(
          'min-h-touch rounded border px-xs text-small',
          tone === 'dark' ? 'border-amana-700 bg-amana text-offwhite' : 'border-line bg-white text-ink',
        )}
      >
        {SUPPORTED_LANGUAGES.map((lng) => (
          <option key={lng} value={lng} lang={lng}>
            {t(`languages.${lng}`)}
          </option>
        ))}
      </select>
    </div>
  );
}
