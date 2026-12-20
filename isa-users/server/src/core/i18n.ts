export const locales = ['en', 'es', 'fr', 'pt'] as const;
export type Locale = (typeof locales)[number];

export const isLocale = (value: unknown): value is Locale => locales.includes(value as Locale);

export const localeFromHeaders = (headers: Record<string, string | undefined>): Locale => {
  const header = Object.entries(headers).find(([name]) => name.toLowerCase() === 'accept-language');
  for (const tag of (header?.[1] ?? '').split(',')) {
    const base = tag.split(';')[0].trim().split('-')[0].toLowerCase();
    if (isLocale(base)) return base;
  }
  return 'en';
};
