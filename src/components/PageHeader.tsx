import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { DirectionalIcon } from './DirectionalIcon';

interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  onBack?: () => void;
  /** Use the page's <h1>. */
  titleId?: string;
}

export function PageHeader({ title, subtitle, onBack, titleId }: PageHeaderProps) {
  const { t } = useTranslation();
  return (
    <header className="flex flex-col gap-xs">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="-ms-3 inline-flex min-h-touch min-w-touch items-center gap-xs self-start rounded px-3 text-small font-medium text-action hover:underline"
        >
          <DirectionalIcon icon={ArrowLeft} className="h-5 w-5" />
          {t('nav.back')}
        </button>
      )}
      <h1 id={titleId} tabIndex={-1} className="text-h2 font-semibold text-ink outline-none md:text-h1">
        {title}
      </h1>
      {subtitle && <p className="text-body text-slate">{subtitle}</p>}
    </header>
  );
}
