import { History, House, Send, Settings, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';
import { cn } from '@/lib/cn';
import { Logo } from './Logo';
import { APP_HOME } from '@/paths';

interface NavItem {
  to: string;
  labelKey: string;
  icon: LucideIcon;
  end?: boolean;
}

const NAV: NavItem[] = [
  { to: APP_HOME, labelKey: 'nav.home', icon: House, end: true },
  { to: '/send', labelKey: 'nav.send', icon: Send },
  { to: '/history', labelKey: 'nav.history', icon: History },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings },
];

export function SkipLink() {
  const { t } = useTranslation();
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:start-sm focus:top-sm focus:z-50 focus:rounded focus:bg-white focus:px-sm focus:py-xs focus:text-action"
    >
      {t('app.skipToContent')}
    </a>
  );
}

/** Signed-in layout: dark green header with the logo, desktop nav in the header, bottom tabs on mobile. */
export function AppShell() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <SkipLink />
      <header className="on-dark bg-amana text-offwhite">
        <div className="mx-auto flex h-16 max-w-content items-center justify-between gap-md px-sm md:px-md">
          <NavLink to={APP_HOME} className="flex min-h-touch items-center rounded" aria-label={t('nav.home')}>
            <Logo height={32} label="AmanaPay" />
          </NavLink>
          <nav aria-label={t('nav.main')} className="hidden md:block">
            <ul className="flex items-center gap-1">
              {NAV.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'inline-flex min-h-touch items-center gap-xs rounded px-sm text-small font-medium transition-colors hover:bg-amana-700',
                        isActive ? 'text-gold' : 'text-offwhite',
                      )
                    }
                  >
                    <item.icon aria-hidden className="h-5 w-5" strokeWidth={1.75} />
                    {t(item.labelKey)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-content flex-1 px-sm pb-3xl pt-md outline-none md:px-md md:pb-2xl md:pt-lg">
        <Outlet />
      </main>

      <nav
        aria-label={t('nav.main')}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="grid grid-cols-4">
          {NAV.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-caption font-medium',
                    isActive ? 'text-action' : 'text-slate',
                  )
                }
              >
                <item.icon aria-hidden className="h-5 w-5" strokeWidth={1.75} />
                {t(item.labelKey)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
