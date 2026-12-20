import type { Locale as ServerLocale } from '@server/core/i18n';

export const locales = ['en', 'es', 'fr', 'pt'] as const;
export type Locale = (typeof locales)[number];

// The server sends text in these languages too; this line fails the type check until
// both list the same ones.
const sameLocales: [Locale, ServerLocale] extends [ServerLocale, Locale] ? true : never = true;
void sameLocales;

export const localeNames: Record<Locale, string> = {
  en: 'English',
  es: 'Español',
  fr: 'Français',
  pt: 'Português',
};

declare const text: unique symbol;
// Only `messages` makes it, so a component that takes Text refuses a raw string.
export type Text = string & { readonly [text]: true };
type Entry = string | ((...args: never[]) => string);
type Resolved<E> = E extends (...args: infer A) => string ? (...args: A) => Text : Text;

const storageKey = 'locale';
// The signed-in user's profile language, kept so the next load starts in it.
const profileKey = 'profileLocale';

// Storage can be blocked (private browsing, an embed on another site).
const stored = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const store = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Not kept.
  }
};

export const isLocale = (value: unknown): value is Locale => locales.includes(value as Locale);
const baseOf = (tag: string) => tag.split('-')[0].toLowerCase();

const pickLocale = (): Locale => {
  const chosen = stored(storageKey);
  if (isLocale(chosen)) return chosen;
  for (const tag of navigator.languages) {
    const base = baseOf(tag);
    if (isLocale(base)) return base;
  }
  const profile = stored(profileKey);
  if (isLocale(profile)) return profile;
  return 'en';
};

export const locale: Locale = pickLocale();
document.documentElement.lang = locale;

export function chooseLocale(next: Locale) {
  store(storageKey, next);
  window.location.reload();
}

// The profile arrives after the page is drawn; its language applies from the next load. No reload here:
// signing in resumes what the user was doing (an activation), and a reload would lose it.
export function rememberProfileLanguage(language: string | undefined) {
  const next = language && isLocale(baseOf(language)) ? baseOf(language) : null;
  if (next !== stored(profileKey)) store(profileKey, next);
}

export function forgetProfileLanguage() {
  store(profileKey, null);
}

export function messages<T extends Record<string, Entry>>(all: {
  [K in keyof T]: Record<Locale, T[K]>;
}): { [K in keyof T]: Resolved<T[K]> } {
  return Object.fromEntries(Object.entries(all).map(([key, entry]) => [key, entry[locale]])) as {
    [K in keyof T]: Resolved<T[K]>;
  };
}
