import { Locale, chooseLocale, locale, localeNames, locales, messages } from '../i18n';

const text = messages({
  language: { en: 'Language', es: 'Idioma', fr: 'Langue', pt: 'Idioma' },
});

export function LanguageSelect() {
  return (
    <select
      className="language-select"
      aria-label={text.language}
      value={locale}
      onChange={(e) => chooseLocale(e.target.value as Locale)}
    >
      {locales.map((l) => (
        <option key={l} value={l}>
          {localeNames[l]}
        </option>
      ))}
    </select>
  );
}
