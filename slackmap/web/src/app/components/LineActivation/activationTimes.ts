import { format } from 'date-fns';
import { dateLocale } from 'dateLocale';
import { messages } from 'i18n';

const text = messages({
  now: { en: 'Now', es: 'Ahora', fr: 'Maintenant', pt: 'Agora' },
  tomorrow: { en: 'Tomorrow', es: 'Mañana', fr: 'Demain', pt: 'Amanhã' },
  today: { en: 'Today', es: 'Hoy', fr: "Aujourd'hui", pt: 'Hoje' },
  sameDay: { en: 'Same day', es: 'El mismo día', fr: 'Le jour même', pt: 'No mesmo dia' },
  nextDay: { en: 'Next day', es: 'Al día siguiente', fr: 'Le lendemain', pt: 'No dia seguinte' },
  oneWeek: { en: '1 week', es: '1 semana', fr: '1 semaine', pt: '1 semana' },
  todayInline: { en: 'today', es: 'hoy', fr: "aujourd'hui", pt: 'hoje' },
  tomorrowInline: { en: 'tomorrow', es: 'mañana', fr: 'demain', pt: 'amanhã' },
  lastHour: {
    en: 'within the last hour',
    es: 'en la última hora',
    fr: 'dans la dernière heure',
    pt: 'na última hora',
  },
  hoursAgo: {
    en: (hours: number) => `${hours} h ago`,
    es: (hours: number) => `hace ${hours} h`,
    fr: (hours: number) => `il y a ${hours} h`,
    pt: (hours: number) => `há ${hours} h`,
  },
  daysAgo: {
    en: (days: number) => `${days} d ago`,
    es: (days: number) => `hace ${days} d`,
    fr: (days: number) => `il y a ${days} j`,
    pt: (days: number) => `há ${days} d`,
  },
});

const weekday = (date: Date) => {
  const name = format(date, 'EEEE', { locale: dateLocale });
  return name.charAt(0).toUpperCase() + name.slice(1);
};

export const maxActivationDays = 14;
const day = 24 * 3600;

const endOfDay = (date: Date) => {
  const end = new Date(date);
  end.setHours(23, 59, 0, 0);
  return Math.floor(end.getTime() / 1000);
};
const startOfDay = (date: Date) => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return Math.floor(start.getTime() / 1000);
};
const addDays = (base: Date, days: number) => {
  const date = new Date(base);
  date.setDate(date.getDate() + days);
  return date;
};
const daysToSaturday = () => (6 - new Date().getDay() + 7) % 7;

export const startPresets = () => [
  { label: text.now, from: undefined },
  { label: text.tomorrow, from: startOfDay(addDays(new Date(), 1)) },
  ...(daysToSaturday() > 1
    ? [{ label: weekday(addDays(new Date(), daysToSaturday())), from: startOfDay(addDays(new Date(), daysToSaturday())) }]
    : []),
];

export const untilPresets = (from?: number) => {
  const base = from ? new Date(from * 1000) : new Date();
  if (from) {
    return [
      { label: text.sameDay, until: endOfDay(base) },
      { label: text.nextDay, until: endOfDay(addDays(base, 1)) },
      { label: text.oneWeek, until: endOfDay(addDays(base, 6)) },
    ];
  }
  const daysToSunday = (7 - base.getDay()) % 7;
  return [
    { label: text.today, until: endOfDay(base) },
    { label: text.tomorrow, until: endOfDay(addDays(base, 1)) },
    ...(daysToSunday > 1 ? [{ label: weekday(addDays(base, daysToSunday)), until: endOfDay(addDays(base, daysToSunday)) }] : []),
    { label: text.oneWeek, until: endOfDay(addDays(base, 7)) },
  ];
};

export const startFromDateInput = (value: string) => startOfDay(new Date(`${value}T00:00`));
export const untilFromDateInput = (value: string) => endOfDay(new Date(`${value}T00:00`));
export const dateInputBounds = (from?: number, after?: number) => {
  const base = from ? new Date(from * 1000) : new Date();
  // An extension offers only days ending after the current end.
  const firstDay = after ? new Date((after + 60) * 1000) : base;
  return {
    min: format(firstDay, 'yyyy-MM-dd'),
    max: format(addDays(base, maxActivationDays - 1), 'yyyy-MM-dd'),
  };
};
export const startInputBounds = () => ({
  min: format(addDays(new Date(), 1), 'yyyy-MM-dd'),
  max: format(addDays(new Date(), maxActivationDays), 'yyyy-MM-dd'),
});

// A day without a chosen hour starts at 00:00 and ends at 23:59; any other time is a chosen whole hour.
export type Bound = 'start' | 'end';
const dayDefault = (date: Date, bound: Bound) => (bound === 'start' ? startOfDay(date) : endOfDay(date));

export const hourOf = (seconds: number, bound: Bound) => {
  const date = new Date(seconds * 1000);
  return seconds === dayDefault(date, bound) ? undefined : date.getHours();
};

export const atHour = (seconds: number, bound: Bound, hour?: number) => {
  const date = new Date(seconds * 1000);
  if (hour === undefined) return dayDefault(date, bound);
  date.setHours(hour, 0, 0, 0);
  return Math.floor(date.getTime() / 1000);
};

export const sameDay = (a?: number, b?: number) =>
  a === b || (a !== undefined && b !== undefined && new Date(a * 1000).toDateString() === new Date(b * 1000).toDateString());

const formatMoment = (seconds: number, bound: Bound) => {
  const date = new Date(seconds * 1000);
  const days = Math.round((startOfDay(date) - startOfDay(new Date())) / day);
  const dayText = days === 0 ? text.todayInline : days === 1 ? text.tomorrowInline : format(date, 'EEE d MMM', { locale: dateLocale });
  return hourOf(seconds, bound) === undefined ? dayText : `${dayText}, ${format(date, 'HH:mm')}`;
};
export const formatStart = (from: number) => formatMoment(from, 'start');
export const formatUntil = (until: number) => formatMoment(until, 'end');

export const formatActivatedAgo = (activatedAt: number) => {
  const hours = Math.floor((Date.now() / 1000 - activatedAt) / 3600);
  if (hours < 1) return text.lastHour;
  if (hours < 24) return text.hoursAgo(hours);
  return text.daysAgo(Math.floor(hours / 24));
};

// A short activation gets no "still up?" nudge; it would show from the start.
export const nudgeToExtend = (from: number, until: number) => until - from >= day && until - Date.now() / 1000 < day;

type Entry = { featureId: string; featureType: string; actionType: string; anonymous?: boolean; date: string };
export const withoutActivationsNearNamedChanges = <T extends Entry>(items: T[]) =>
  items.filter(
    (c) =>
      !(
        c.actionType === 'activated' &&
        c.anonymous &&
        items.some(
          (other) =>
            !other.anonymous &&
            other.featureId === c.featureId &&
            other.featureType === c.featureType &&
            Math.abs(new Date(other.date).getTime() - new Date(c.date).getTime()) < 7 * day * 1000,
        )
      ),
  );
