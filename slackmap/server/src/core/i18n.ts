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

// The message, and so the logs and the status, keep the English.
// `code`, when given, is what the web app decides on, never the text.
export class TranslatedError extends Error {
  constructor(
    prefix: 'Validation' | 'Forbidden',
    readonly texts: Record<Locale, string>,
    readonly code?: string,
  ) {
    super(`${prefix}: ${texts.en}`);
  }
}

export const localeOfUser = (language: string | undefined): Locale => {
  const base = language?.split('-')[0].toLowerCase();
  return isLocale(base) ? base : 'en';
};

export const thisFeature: Record<Locale, Record<'line' | 'spot' | 'guide' | 'group', string>> = {
  en: { line: 'this line', spot: 'this spot', guide: 'this guide', group: 'this group' },
  es: { line: 'esta línea', spot: 'este spot', guide: 'esta guía', group: 'este grupo' },
  fr: { line: 'cette ligne', spot: 'ce spot', guide: 'ce guide', group: 'ce groupe' },
  pt: { line: 'esta linha', spot: 'este spot', guide: 'este guia', group: 'este grupo' },
};

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
