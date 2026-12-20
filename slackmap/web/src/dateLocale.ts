import type { Locale as DateFnsLocale } from 'date-fns';
import { enGB, es, fr, ptBR } from 'date-fns/locale';

import { Locale, locale } from 'i18n';

const dateFnsLocales: Record<Locale, DateFnsLocale> = { en: enGB, es, fr, pt: ptBR };

// Pass to every date-fns `format` that a reader sees.
export const dateLocale = dateFnsLocales[locale];
