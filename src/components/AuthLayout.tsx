import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageSelect } from './LanguageSwitcher';
import { Logo } from './Logo';
import { SkipLink } from './AppShell';

/**
 * Sign-in and onboarding layout. Desktop: a dark green brand panel (with the logo) beside the form.
 * Mobile: a dark green band on top, the form below.
 */
export function AuthLayout({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen flex-col bg-ivory md:flex-row">
      <SkipLink />
      <aside className="on-dark relative flex flex-col justify-between gap-md overflow-hidden bg-amana px-sm py-md text-offwhite md:sticky md:top-0 md:h-screen md:w-[40%] md:max-w-[520px] md:px-xl md:py-xl">
        <div className="zellige pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative flex items-center justify-between gap-sm">
          <Logo height={36} />
          <LanguageSelect tone="dark" />
        </div>
        <div className="relative hidden flex-col gap-sm pb-2xl md:flex">
          <p className="text-h1 font-semibold text-offwhite">{t('app.tagline')}</p>
          <p className="text-body text-offwhite">{t('app.taglineBody')}</p>
        </div>
      </aside>
      <main id="main" tabIndex={-1} className="flex flex-1 justify-center px-sm py-lg outline-none md:items-center md:px-xl md:py-2xl">
        <div className={wide ? 'w-full max-w-[720px]' : 'w-full max-w-form'}>{children}</div>
      </main>
    </div>
  );
}
