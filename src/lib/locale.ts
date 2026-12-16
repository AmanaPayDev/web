export const SUPPORTED_LANGUAGES = ['fr', 'ar', 'en'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = 'fr';

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (SUPPORTED_LANGUAGES as readonly string[]).includes(value);
}

/** Narrows any i18next language string (e.g. "fr-FR") to a supported language. */
export function toLanguage(value: string | undefined): Language {
  const base = value?.split('-')[0];
  return isLanguage(base) ? base : DEFAULT_LANGUAGE;
}

export function textDirection(language: Language): 'rtl' | 'ltr' {
  return language === 'ar' ? 'rtl' : 'ltr';
}

/** BCP 47 tags for Intl. Arabic uses Western digits everywhere (product decision). */
export const INTL_LOCALE: Record<Language, string> = {
  fr: 'fr-DZ',
  en: 'en-GB',
  ar: 'ar-DZ-u-nu-latn',
};
