export const locales = ['en', 'es', 'fr', 'pt'] as const;
export type Locale = (typeof locales)[number];

// Well-formed and canonical, so an app's Intl takes it as it is.
export const isLanguageTag = (value: unknown) => {
  if (typeof value !== 'string' || !/^[a-z]{2,3}(-[A-Za-z0-9]{1,8})*$/.test(value)) return false;
  try {
    new Intl.DisplayNames('en', { type: 'language' }).of(value);
    return Intl.getCanonicalLocales(value)[0] === value;
  } catch {
    return false;
  }
};

export const isLocale = (value: unknown): value is Locale => locales.includes(value as Locale);

export const localeFromHeaders = (headers: Record<string, string | undefined>): Locale => {
  const header = Object.entries(headers).find(([name]) => name.toLowerCase() === 'accept-language');
  for (const tag of (header?.[1] ?? '').split(',')) {
    const base = tag.split(';')[0].trim().split('-')[0].toLowerCase();
    if (isLocale(base)) return base;
  }
  return 'en';
};
