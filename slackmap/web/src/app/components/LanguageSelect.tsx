import { Box } from '@mui/material';

import { Locale, chooseLocale, locale, localeNames, locales, messages } from 'i18n';

const text = messages({
  language: { en: 'Language', es: 'Idioma', fr: 'Langue', pt: 'Idioma' },
});

export const LanguageSelect = () => (
  <Box
    component="select"
    aria-label={text.language}
    value={locale}
    onChange={(e: React.ChangeEvent<HTMLSelectElement>) => chooseLocale(e.target.value as Locale)}
    sx={{
      mt: 1,
      px: 1,
      py: 0.5,
      font: 'inherit',
      fontSize: 12.5,
      fontWeight: 500,
      color: 'text.secondary',
      bgcolor: 'transparent',
      border: '1px solid currentColor',
      borderRadius: 2,
      cursor: 'pointer',
    }}
  >
    {locales.map((l) => (
      <option key={l} value={l}>
        {localeNames[l]}
      </option>
    ))}
  </Box>
);
