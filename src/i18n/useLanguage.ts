import { useTranslation } from 'react-i18next';
import { toLanguage, type Language } from '@/lib/locale';

/** The active UI language, narrowed to fr | ar | en. Re-renders on change. */
export function useLanguage(): Language {
  const { i18n } = useTranslation();
  return toLanguage(i18n.resolvedLanguage ?? i18n.language);
}
