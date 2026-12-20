import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import LinkIcon from '@mui/icons-material/Link';
import ScheduleIcon from '@mui/icons-material/Schedule';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import CheckIcon from '@mui/icons-material/Check';
import LockIcon from '@mui/icons-material/Lock';
import SensorsIcon from '@mui/icons-material/Sensors';
import ShareIcon from '@mui/icons-material/Share';
import { Box, Button, ButtonBase, Checkbox, Chip, FormControlLabel, Link, Stack, Typography } from '@mui/material';

import { lineApi } from 'app/api/line-api';
import { meApi } from 'app/api/me-api';
import { spotApi } from 'app/api/spot-api';
import type { AppDispatch } from 'store';
import { useSignInDialog } from 'app/components/Dialogs/useSignInDialog';
import { useResumeAfterSignIn } from 'app/signIn';
import { selectIsUserSignedIn } from 'app/slices/app/selectors';
import { format } from 'date-fns';
import { dateLocale } from 'dateLocale';
import { Text, messages } from 'i18n';
import { ui } from 'styles/theme/ui';
import { showErrorNotification, showInfoNotification, showSuccessNotification } from 'utils';

import { ActivateDialog, ActivationMode } from './ActivateDialog';
import { ActivationDatesField, PublicDates } from './ActivationDatesField';
import { DatesPicker } from './DatesPicker';
import {
  ActivationDate,
  ActivationError,
  ManageAuth,
  NoPassError,
  activateAnonymously,
  activateDatesWithName,
  activateWithName,
  consumeManageLinkFromUrl,
  deactivate,
  extendActivation,
  manageLinkFor,
  manageLinkOf,
  setRemind,
  ActivationTarget,
} from './activationApi';
import {
  Bound,
  atHour,
  dateInputBounds,
  formatActivatedAgo,
  formatStart,
  formatUntil,
  hourOf,
  maxActivationDays,
  nudgeToExtend,
  sameDay,
  startFromDateInput,
  startInputBounds,
  startPresets,
  untilFromDateInput,
  untilPresets,
} from './activationTimes';
import { hasPass, passQuota, refillSettled } from './passes';

type FeatureType = 'line' | 'spot';

const text = messages({
  withMyName: { en: 'With my name', es: 'Con mi nombre', fr: 'Avec mon nom', pt: 'Com meu nome' },
  anonymous: { en: 'Anonymous', es: 'Anónimo', fr: 'Anonyme', pt: 'Anônimo' },
  change: { en: 'change', es: 'cambiar', fr: 'modifier', pt: 'alterar' },
  now: { en: 'Now', es: 'Ahora', fr: 'Maintenant', pt: 'Agora' },
  startOfDay: { en: 'Start of day', es: 'Inicio del día', fr: 'Début de journée', pt: 'Início do dia' },
  endOfDay: { en: 'End of day', es: 'Fin del día', fr: 'Fin de journée', pt: 'Fim do dia' },
  usedAll: {
    en: (used: number, limit: number, month: string) => `Used ${used}/${limit} this month · more on 1 ${month}`,
    es: (used: number, limit: number, month: string) => `Usados ${used}/${limit} este mes · más el 1 de ${month}`,
    fr: (used: number, limit: number, month: string) => `${used}/${limit} utilisés ce mois-ci · d’autres le 1er ${month}`,
    pt: (used: number, limit: number, month: string) => `Usados ${used}/${limit} este mês · mais em 1º de ${month}`,
  },
  usedElsewhere: {
    en: (used: number, limit: number) => `Used ${used}/${limit} this month, on your other devices`,
    es: (used: number, limit: number) => `Usados ${used}/${limit} este mes, en tus otros dispositivos`,
    fr: (used: number, limit: number) => `${used}/${limit} utilisés ce mois-ci, sur vos autres appareils`,
    pt: (used: number, limit: number) => `Usados ${used}/${limit} este mês, nos seus outros dispositivos`,
  },
  noPassYet: {
    en: (month: string) => `No pass on this device yet · more on 1 ${month}`,
    es: (month: string) => `Aún no hay pase en este dispositivo · más el 1 de ${month}`,
    fr: (month: string) => `Pas encore de pass sur cet appareil · d’autres le 1er ${month}`,
    pt: (month: string) => `Ainda não há passe neste dispositivo · mais em 1º de ${month}`,
  },
  stillWithName: {
    en: (reason: string) => `${reason}. You can still activate with your name.`,
    es: (reason: string) => `${reason}. Aún puedes activar con tu nombre.`,
    fr: (reason: string) => `${reason}. Vous pouvez toujours activer avec votre nom.`,
    pt: (reason: string) => `${reason}. Você ainda pode ativar com seu nome.`,
  },
  extendedUntil: {
    en: (until: string) => `Extended until ${until}`,
    es: (until: string) => `Extendido hasta ${until}`,
    fr: (until: string) => `Prolongé jusqu’à ${until}`,
    pt: (until: string) => `Estendido até ${until}`,
  },
  deactivatedForDate: {
    en: 'Deactivated for this date',
    es: 'Desactivado para esta fecha',
    fr: 'Désactivé pour cette date',
    pt: 'Desativado para esta data',
  },
  deactivated: { en: 'Deactivated', es: 'Desactivado', fr: 'Désactivé', pt: 'Desativado' },
  shareTitle: {
    en: 'SlackMap manage link',
    es: 'Enlace de gestión de SlackMap',
    fr: 'Lien de gestion SlackMap',
    pt: 'Link de gerenciamento do SlackMap',
  },
  shareText: {
    en: (name: string) => `Manage ${name} on SlackMap`,
    es: (name: string) => `Gestiona ${name} en SlackMap`,
    fr: (name: string) => `Gérez ${name} sur SlackMap`,
    pt: (name: string) => `Gerencie ${name} no SlackMap`,
  },
  linkCopied: {
    en: 'Manage link copied',
    es: 'Enlace de gestión copiado',
    fr: 'Lien de gestion copié',
    pt: 'Link de gerenciamento copiado',
  },
  once: { en: 'Once', es: 'Una vez', fr: 'Une fois', pt: 'Uma vez' },
  severalDates: { en: 'Several dates', es: 'Varias fechas', fr: 'Plusieurs dates', pt: 'Várias datas' },
  whichDates: { en: 'Which dates?', es: '¿Qué fechas?', fr: 'Quelles dates ?', pt: 'Quais datas?' },
  pickedDates: {
    en: (n: number, first: string, type: FeatureType) =>
      `${n} date${n > 1 ? 's' : ''}, first ${first}. Your name and dates show on the ${type}.`,
    es: (n: number, first: string, type: FeatureType) =>
      `${n} fecha${n > 1 ? 's' : ''}, la primera ${first}. Tu nombre y las fechas aparecen en ${type === 'line' ? 'la línea' : 'el spot'}.`,
    fr: (n: number, first: string, type: FeatureType) =>
      `${n} date${n > 1 ? 's' : ''}, la première ${first}. Votre nom et les dates apparaissent sur ${type === 'line' ? 'la ligne' : 'le spot'}.`,
    pt: (n: number, first: string, type: FeatureType) =>
      `${n} data${n > 1 ? 's' : ''}, a primeira ${first}. Seu nome e as datas aparecem ${type === 'line' ? 'na linha' : 'no spot'}.`,
  },
  tapDays: {
    en: 'Tap the days you meet there, up to 3 months ahead.',
    es: 'Toca los días en que se juntan ahí, con hasta 3 meses de antelación.',
    fr: 'Touchez les jours où vous vous y retrouvez, jusqu’à 3 mois à l’avance.',
    pt: 'Toque nos dias em que vocês se encontram lá, com até 3 meses de antecedência.',
  },
  starts: { en: 'Starts', es: 'Empieza', fr: 'Début', pt: 'Começa' },
  untilWhen: { en: 'Up until when?', es: '¿Hasta cuándo?', fr: 'Jusqu’à quand ?', pt: 'Até quando?' },
  onMapFromGoneAfter: {
    en: (from: string, until: string) => `On the map from ${from}, gone after ${until}.`,
    es: (from: string, until: string) => `En el mapa desde ${from}, desaparece después de ${until}.`,
    fr: (from: string, until: string) => `Sur la carte dès ${from}, disparaît après ${until}.`,
    pt: (from: string, until: string) => `No mapa a partir de ${from}, some depois de ${until}.`,
  },
  goneAfter: {
    en: (until: string) => `Gone from the map after ${until}.`,
    es: (until: string) => `Desaparece del mapa después de ${until}.`,
    fr: (until: string) => `Disparaît de la carte après ${until}.`,
    pt: (until: string) => `Some do mapa depois de ${until}.`,
  },
  pickDay: {
    en: 'Pick a day and, if you like, a time, up to 14 days.',
    es: 'Elige un día y, si quieres, una hora, hasta 14 días.',
    fr: 'Choisissez un jour et, si vous voulez, une heure, jusqu’à 14 jours.',
    pt: 'Escolha um dia e, se quiser, um horário, até 14 dias.',
  },
  emailBeforeLast: {
    en: 'Email me before my last date',
    es: 'Envíame un email antes de mi última fecha',
    fr: 'M’envoyer un e-mail avant ma dernière date',
    pt: 'Me envie um e-mail antes da minha última data',
  },
  emailBeforeEnd: {
    en: 'Email me before it ends',
    es: 'Envíame un email antes de que termine',
    fr: 'M’envoyer un e-mail avant la fin',
    pt: 'Me envie um e-mail antes de terminar',
  },
  failed: { en: 'Something went wrong', es: 'Algo salió mal', fr: 'Une erreur est survenue', pt: 'Algo deu errado' },
  cancel: { en: 'Cancel', es: 'Cancelar', fr: 'Annuler', pt: 'Cancelar' },
  activate: { en: 'Activate', es: 'Activar', fr: 'Activer', pt: 'Ativar' },
  datesSet: {
    en: (n: number, first: string) => `${n} date${n > 1 ? 's' : ''} set, first ${first}`,
    es: (n: number, first: string) => `${n} fecha${n > 1 ? 's' : ''} fijada${n > 1 ? 's' : ''}, la primera ${first}`,
    fr: (n: number, first: string) => `${n} date${n > 1 ? 's' : ''} fixée${n > 1 ? 's' : ''}, la première ${first}`,
    pt: (n: number, first: string) => `${n} data${n > 1 ? 's' : ''} definida${n > 1 ? 's' : ''}, a primeira ${first}`,
  },
  startsUntil: {
    en: (from: string, until: string) => `Starts ${from}, until ${until}`,
    es: (from: string, until: string) => `Empieza ${from}, hasta ${until}`,
    fr: (from: string, until: string) => `Début ${from}, jusqu’à ${until}`,
    pt: (from: string, until: string) => `Começa ${from}, até ${until}`,
  },
  activeUntil: {
    en: (until: string) => `Active until ${until}`,
    es: (until: string) => `Activación hasta ${until}`,
    fr: (until: string) => `Activation jusqu’à ${until}`,
    pt: (until: string) => `Ativação até ${until}`,
  },
  eachDateOnMap: {
    en: 'Each date is on the map when it starts',
    es: 'Cada fecha aparece en el mapa cuando empieza',
    fr: 'Chaque date apparaît sur la carte à son début',
    pt: 'Cada data aparece no mapa quando começa',
  },
  onMapWhenStarts: {
    en: 'On the map when it starts',
    es: 'En el mapa cuando empiece',
    fr: 'Sur la carte dès le début',
    pt: 'No mapa quando começar',
  },
  onMapWithinMinute: {
    en: 'On the map within a minute',
    es: 'En el mapa en menos de un minuto',
    fr: 'Sur la carte d’ici une minute',
    pt: 'No mapa em até um minuto',
  },
  withYourName: { en: ', with your name.', es: ', con tu nombre.', fr: ', avec votre nom.', pt: ', com seu nome.' },
  anonymously: { en: ', anonymously.', es: ', de forma anónima.', fr: ', anonymement.', pt: ', de forma anônima.' },
  shareLink: { en: 'Share link', es: 'Compartir enlace', fr: 'Partager le lien', pt: 'Compartilhar link' },
  otherPhoneOrCrew: {
    en: 'other phone or crew',
    es: 'otro teléfono o tu gente',
    fr: 'autre téléphone ou équipe',
    pt: 'outro celular ou sua turma',
  },
  browserKeepsLink: {
    en: 'This browser keeps the manage link.',
    es: 'Este navegador guarda el enlace de gestión.',
    fr: 'Ce navigateur garde le lien de gestion.',
    pt: 'Este navegador guarda o link de gerenciamento.',
  },
  done: { en: 'Done', es: 'Listo', fr: 'Terminé', pt: 'Pronto' },
  riggedNow: {
    en: (type: FeatureType) => 'Rigged right now? Let others know, safely.',
    es: (type: FeatureType) => `¿${type === 'line' ? 'Montada' : 'Montado'} ahora mismo? Avisa a los demás, con seguridad.`,
    fr: (type: FeatureType) => `${type === 'line' ? 'Montée' : 'Monté'} en ce moment ? Prévenez les autres, en sécurité.`,
    pt: (type: FeatureType) => `${type === 'line' ? 'Montada' : 'Montado'} agora? Avise os outros, com segurança.`,
  },
  scheduled: { en: 'Scheduled', es: 'Programado', fr: 'Planifié', pt: 'Agendado' },
  active: { en: 'Active', es: 'Activo', fr: 'Actif', pt: 'Ativo' },
  fromUntil: {
    en: (from: string, until: string) => `from ${from} until ${until}`,
    es: (from: string, until: string) => `desde ${from} hasta ${until}`,
    fr: (from: string, until: string) => `de ${from} jusqu’à ${until}`,
    pt: (from: string, until: string) => `de ${from} até ${until}`,
  },
  until: {
    en: (until: string) => `until ${until}`,
    es: (until: string) => `hasta ${until}`,
    fr: (until: string) => `jusqu’à ${until}`,
    pt: (until: string) => `até ${until}`,
  },
  activatedAgo: {
    en: (type: FeatureType, ago: string) => `Activated ${ago}`,
    es: (type: FeatureType, ago: string) => `${type === 'line' ? 'Activada' : 'Activado'} ${ago}`,
    fr: (type: FeatureType, ago: string) => `${type === 'line' ? 'Activée' : 'Activé'} ${ago}`,
    pt: (type: FeatureType, ago: string) => `${type === 'line' ? 'Ativada' : 'Ativado'} ${ago}`,
  },
  by: {
    en: (name: string) => ` by ${name}`,
    es: (name: string) => ` por ${name}`,
    fr: (name: string) => ` par ${name}`,
    pt: (name: string) => ` por ${name}`,
  },
  youHaveLink: {
    en: ' · you have the manage link',
    es: ' · tienes el enlace de gestión',
    fr: ' · vous avez le lien de gestion',
    pt: ' · você tem o link de gerenciamento',
  },
  youActivated: {
    en: ' · you activated it',
    es: ' · tu activación',
    fr: ' · votre activation',
    pt: ' · você ativou',
  },
  extendUntilQ: { en: 'Extend until?', es: '¿Extender hasta cuándo?', fr: 'Prolonger jusqu’à quand ?', pt: 'Estender até quando?' },
  pickLater: {
    en: 'Pick a later day or time.',
    es: 'Elige un día u hora posterior.',
    fr: 'Choisissez un jour ou une heure plus tard.',
    pt: 'Escolha um dia ou horário mais tarde.',
  },
  extend: { en: 'Extend', es: 'Extender', fr: 'Prolonger', pt: 'Estender' },
  deactivateForDateQ: {
    en: 'Deactivate for this date?',
    es: '¿Desactivar para esta fecha?',
    fr: 'Désactiver pour cette date ?',
    pt: 'Desativar para esta data?',
  },
  deactivateQ: { en: 'Deactivate?', es: '¿Desactivar?', fr: 'Désactiver ?', pt: 'Desativar?' },
  otherDatesStay: {
    en: 'Your other dates stay.',
    es: 'Tus otras fechas se mantienen.',
    fr: 'Vos autres dates restent.',
    pt: 'Suas outras datas continuam.',
  },
  linkStops: {
    en: 'The manage link stops working.',
    es: 'El enlace de gestión deja de funcionar.',
    fr: 'Le lien de gestion ne fonctionnera plus.',
    pt: 'O link de gerenciamento para de funcionar.',
  },
  goneFromMap: {
    en: 'It is gone from the map.',
    es: 'Desaparece del mapa.',
    fr: 'Disparaît de la carte.',
    pt: 'Some do mapa.',
  },
  keep: { en: 'Keep', es: 'Mantener', fr: 'Garder', pt: 'Manter' },
  deactivate: { en: 'Deactivate', es: 'Desactivar', fr: 'Désactiver', pt: 'Desativar' },
  endsStillUp: {
    en: (until: string) => `Ends ${until}. Still up?`,
    es: (until: string) => `Termina ${until}. ¿Sigue en pie?`,
    fr: (until: string) => `Se termine ${until}. Toujours en place ?`,
    pt: (until: string) => `Termina ${until}. Ainda está de pé?`,
  },
  shareManageLink: {
    en: 'Share manage link',
    es: 'Compartir enlace de gestión',
    fr: 'Partager le lien de gestion',
    pt: 'Compartilhar link de gerenciamento',
  },
});

interface Props {
  target: ActivationTarget;
  featureName: string;
  activation?: { from: number; until: number; activatedAt: number; activatedBy?: string; fromDates: boolean };
  activationDates?: PublicDates;
  onChanged: () => void;
}

// The choice happens in a pop-up; every step after it happens inside the card.
type Step = 'until' | 'done' | 'extend' | 'confirmDeactivate';

const Section = (props: { active?: boolean; children: React.ReactNode }) => (
  <Stack spacing={1.25} sx={{ borderRadius: '14px', p: 1.5, bgcolor: props.active ? ui.activeTint : ui.fill }}>
    {props.children}
  </Stack>
);

const ModePill = (props: { mode: ActivationMode; onChange: () => void }) => (
  <Stack direction="row" sx={{ alignItems: 'center' }}>
    <Chip
      size="small"
      icon={props.mode === 'named' ? <BadgeOutlinedIcon /> : <VisibilityOffOutlinedIcon />}
      label={props.mode === 'named' ? text.withMyName : text.anonymous}
      sx={{ bgcolor: '#fff', fontWeight: 600, '& .MuiChip-icon': { fontSize: 16, ml: 0.75 } }}
    />
    <Link component="button" variant="body2" onClick={props.onChange} sx={{ ml: 'auto', fontWeight: 600 }}>
      {text.change}
    </Link>
  </Stack>
);

const chipSx = (selected: boolean, color: string, onColor: string) => ({
  fontWeight: 600,
  bgcolor: selected ? color : '#fff',
  color: selected ? onColor : 'text.primary',
  '&&:hover': { bgcolor: selected ? color : ui.fillHover },
});

const chipBoxSx = { display: 'inline-flex', alignItems: 'center', gap: 0.5, px: 1.25, height: 32, borderRadius: 999, bgcolor: '#fff', color: 'text.secondary' };

const DateChip = (props: { bounds: { min: string; max: string }; onPick: (value: string) => void }) => (
  <Box component="label" sx={chipBoxSx}>
    <CalendarMonthOutlinedIcon sx={{ fontSize: 16 }} />
    <Box
      component="input"
      type="date"
      {...props.bounds}
      // iOS fills an empty date with today as the picker opens.
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        if (value && value >= props.bounds.min && value <= props.bounds.max) props.onPick(value);
      }}
      sx={{ border: 0, font: 'inherit', fontSize: 13, color: 'text.primary', bgcolor: 'transparent', width: 120 }}
    />
  </Box>
);

const hours = Array.from({ length: 23 }, (_, i) => i + 1);

const HourChip = (props: {
  value: number;
  bound: Bound;
  min: number;
  max: number;
  emptyLabel: Text;
  empty?: number;
  onPick: (value?: number) => void;
}) => {
  const hour = hourOf(props.value, props.bound);
  const offered = hours.filter((h) => {
    const at = atHour(props.value, props.bound, h);
    return h === hour || (at > props.min && at <= props.max);
  });
  return (
    <Box component="label" sx={chipBoxSx}>
      <ScheduleIcon sx={{ fontSize: 16 }} />
      <Box
        component="select"
        value={hour ?? ''}
        onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
          props.onPick(e.target.value === '' ? props.empty : atHour(props.value, props.bound, Number(e.target.value)))
        }
        sx={{ border: 0, font: 'inherit', fontSize: 13, color: 'text.primary', bgcolor: 'transparent' }}
      >
        <option value="">{props.emptyLabel}</option>
        {offered.map((h) => (
          <option key={h} value={h}>
            {`${String(h).padStart(2, '0')}:00`}
          </option>
        ))}
      </Box>
    </Box>
  );
};

const nowSeconds = () => Math.floor(Date.now() / 1000);
const daySeconds = 24 * 3600;

const keepHour = (day: number, current: number | undefined, bound: Bound, min: number, max: number) => {
  const hour = current === undefined ? undefined : hourOf(current, bound);
  const at = atHour(day, bound, hour);
  return at > min && at <= max ? at : day;
};

const StartChips = (props: { value?: number; onPick: (from?: number) => void }) => {
  const max = nowSeconds() + maxActivationDays * daySeconds;
  const today = atHour(nowSeconds(), 'start');
  const day = props.value ?? today;
  const onToday = sameDay(day, today);
  const pickDay = (day?: number) => props.onPick(day === undefined ? undefined : keepHour(day, props.value, 'start', 0, max));
  return (
    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
      {startPresets().map((p) => (
        <Chip key={p.label} label={p.label} onClick={() => pickDay(p.from)} sx={chipSx(p.from === undefined ? onToday : sameDay(props.value, p.from), ui.blue, ui.onBlue)} />
      ))}
      <DateChip bounds={startInputBounds()} onPick={(value) => pickDay(startFromDateInput(value))} />
      <HourChip
        value={day}
        bound="start"
        min={onToday ? nowSeconds() : 0}
        max={max}
        emptyLabel={onToday ? text.now : text.startOfDay}
        empty={onToday ? undefined : atHour(day, 'start')}
        onPick={props.onPick}
      />
    </Stack>
  );
};

const UntilChips = (props: { from?: number; after?: number; value?: number; onPick: (until: number) => void }) => {
  const presets = untilPresets(props.from).filter((p) => !props.after || p.until > props.after);
  const min = Math.max(nowSeconds(), props.from ?? 0, props.after ?? 0);
  const max = Math.max(props.from ?? 0, nowSeconds()) + maxActivationDays * daySeconds;
  const pickDay = (day: number) => props.onPick(keepHour(day, props.value, 'end', min, max));
  return (
    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
      {presets.map((p) => (
        <Chip key={p.label} label={p.label} onClick={() => pickDay(p.until)} sx={chipSx(sameDay(props.value, p.until), ui.active, ui.onActive)} />
      ))}
      <DateChip bounds={dateInputBounds(props.from, props.after)} onPick={(value) => pickDay(untilFromDateInput(value))} />
      {props.value !== undefined && (
        <HourChip value={props.value} bound="end" min={min} max={max} emptyLabel={text.endOfDay} empty={atHour(props.value, 'end')} onPick={(v) => v !== undefined && props.onPick(v)} />
      )}
    </Stack>
  );
};

const Tile = (props: { icon: React.ReactNode; title: Text; line: Text; onClick: () => void }) => (
  <ButtonBase
    onClick={props.onClick}
    sx={{ flex: 1, flexDirection: 'column', gap: 0.25, p: 1.25, borderRadius: '12px', bgcolor: '#fff', '&:hover': { bgcolor: ui.fill } }}
  >
    <Box sx={{ color: ui.activeInk, '& .MuiSvgIcon-root': { fontSize: 22 } }}>{props.icon}</Box>
    <Typography variant="body2Bold">{props.title}</Typography>
    <Typography variant="caption" color="text.secondary">
      {props.line}
    </Typography>
  </ButtonBase>
);

const nextMonthName = () => {
  const d = new Date();
  return format(new Date(d.getFullYear(), d.getMonth() + 1, 1), 'MMMM', { locale: dateLocale });
};

const noPassReason = () => {
  const quota = passQuota();
  if (quota && quota.used >= quota.limit) return text.usedAll(quota.used, quota.limit, nextMonthName());
  if (quota) return text.usedElsewhere(quota.used, quota.limit);
  return text.noPassYet(nextMonthName());
};

export const ActivationField = (props: Props) => {
  const dispatch = useDispatch();
  const isSignedIn = useSelector(selectIsUserSignedIn);
  const { SignInDialog, showSignInDialog } = useSignInDialog();

  const [link, setLink] = useState<{ code: string; activatedAt: number }>();
  const [several, setSeveral] = useState(false);
  const [pickedDates, setPickedDates] = useState<ActivationDate[]>([]);
  const [remind, setRemindChoice] = useState(true);
  const [doneDates, setDoneDates] = useState<number>();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mode, setMode] = useState<ActivationMode>('anonymous');
  const [step, setStep] = useState<Step>();
  const [from, setFrom] = useState<number>();
  const [until, setUntil] = useState<number>();
  const [busy, setBusy] = useState(false);
  const [doneUntil, setDoneUntil] = useState<number>();
  const [doneFrom, setDoneFrom] = useState<number>();
  const [extendUntil, setExtendUntil] = useState<number>();

  useEffect(() => {
    consumeManageLinkFromUrl(props.target);
    setLink(manageLinkFor(props.target, props.activation, props.activationDates));
  }, [props.target.type, props.target.id, props.activation?.activatedAt, props.activationDates?.activatedAt]);

  const { data: mine, refetch: refetchMine } = meApi.useGetMyActivationsQuery(undefined, { skip: !isSignedIn });
  const ownOf = (kind: 'once' | 'dates') =>
    mine?.activations.find((a) => a.kind === kind && a.featureType === props.target.type && a.featureId === props.target.id);
  const ownOnce = ownOf('once');
  const ownDates = ownOf('dates');

  useEffect(() => {
    setStep(undefined);
    setExtendUntil(undefined);
  }, [props.target.type, props.target.id]);

  const activation = props.activation;
  const dates = props.activationDates;
  const fromDates = Boolean(activation?.fromDates);
  const activationAuth: ManageAuth | undefined =
    activation && link?.activatedAt === activation.activatedAt
      ? { code: link.code }
      : activation && (ownOnce || (ownDates && fromDates))
        ? 'owner'
        : undefined;
  const code = activationAuth && activationAuth !== 'owner' ? activationAuth.code : undefined;
  const manageLink = link ? manageLinkOf(props.target, link) : undefined;
  // Never a signed-in call right after an anonymous action: the two would be one moment in the logs. After one, the
  // card is updated from what the action returned instead of being fetched again.
  type CardActivation = NonNullable<Props['activation']>;
  const changed = (named: boolean, anonymousResult?: (current?: CardActivation) => CardActivation | undefined) => {
    if (named || !anonymousResult) {
      props.onChanged();
      if (named && isSignedIn) refetchMine();
      return;
    }
    const patch = (details: { activation?: CardActivation }) => {
      details.activation = anonymousResult(details.activation);
    };
    const update =
      props.target.type === 'line'
        ? lineApi.util.updateQueryData('getLineDetails', props.target.id, patch)
        : spotApi.util.updateQueryData('getSpotDetails', props.target.id, patch);
    (dispatch as AppDispatch)(update);
  };
  const isNamed = Boolean(activation?.activatedBy);

  const fail = (error: unknown) => {
    const message =
      error instanceof NoPassError
        ? text.stillWithName(noPassReason())
        : error instanceof ActivationError
          ? error.text
          : text.failed;
    dispatch(showErrorNotification(message));
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };

  // A first sign-in on this device is still fetching passes; opening before they land would show
  // anonymous as unavailable.
  useResumeAfterSignIn('activate', () => refillSettled().then(() => setDialogOpen(true)));

  const onActivateClicked = () => {
    if (!isSignedIn) return showSignInDialog({ resume: 'activate' });
    setDialogOpen(true);
  };

  const onChoose = (chosen: ActivationMode) => {
    setMode(chosen);
    setSeveral(false);
    setRemindChoice(true);
    setDialogOpen(false);
    setFrom(undefined);
    setUntil(untilPresets()[0].until);
    setStep('until');
  };

  const onActivate = () =>
    run(async () => {
      if (mode === 'named' && several) {
        const result = await activateDatesWithName(props.target, pickedDates, remind);
        setLink(manageLinkFor(props.target, result));
        setDoneDates(result.dates.length);
        setDoneFrom(result.dates[0].from);
        setDoneUntil(result.dates[0].until);
        setStep('done');
        return;
      }
      if (!until) return;
      const result =
        mode === 'named'
          ? await activateWithName(props.target, until, from, remind)
          : await activateAnonymously(props.target, until, from);
      setLink(manageLinkFor(props.target, result));
      setDoneDates(undefined);
      setDoneFrom(result.from);
      setDoneUntil(result.until);
      // The card reloads on onChanged and would drop this step, so it reloads when the step is closed.
      setStep('done');
    });

  const onExtend = (newUntil: number) =>
    run(async () => {
      if (!activationAuth) return;
      await extendActivation(props.target, activationAuth, newUntil);
      setStep(undefined);
      setExtendUntil(undefined);
      dispatch(showSuccessNotification(text.extendedUntil(formatUntil(newUntil))));
      changed(isNamed, (current) => current && { ...current, until: newUntil });
    });

  const onDeactivate = () =>
    run(async () => {
      if (!activationAuth) return;
      await deactivate(props.target, activationAuth);
      setStep(undefined);
      dispatch(showSuccessNotification(fromDates ? text.deactivatedForDate : text.deactivated));
      changed(isNamed, () => undefined);
    });

  const onShare = async () => {
    if (!manageLink) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: text.shareTitle, text: text.shareText(props.featureName), url: manageLink });
        return;
      }
      await navigator.clipboard.writeText(manageLink);
      dispatch(showInfoNotification(text.linkCopied));
    } catch {}
  };

  const dialog = (
    <ActivateDialog
      open={dialogOpen}
      featureName={props.featureName}
      anonymousUnavailable={hasPass() ? undefined : noPassReason()}
      onClose={() => setDialogOpen(false)}
      onChoose={onChoose}
    />
  );

  const datesField = (
    <ActivationDatesField
      target={props.target}
      dates={dates}
      link={link}
      own={ownDates}
      showNext={!fromDates}
      onChanged={() => changed(true)}
    />
  );

  if (step === 'until' && !activation) {
    return (
      <>
        {dialog}
        <Section>
          <ModePill mode={mode} onChange={() => setDialogOpen(true)} />
          {mode === 'named' && !dates && (
            <Stack direction="row" sx={{ gap: 0.75 }}>
              <Chip label={text.once} onClick={() => setSeveral(false)} sx={chipSx(!several, ui.blue, ui.onBlue)} />
              <Chip label={text.severalDates} onClick={() => setSeveral(true)} sx={chipSx(several, ui.blue, ui.onBlue)} />
            </Stack>
          )}
          {mode === 'named' && several ? (
            <>
              <Typography variant="subtitle1">{text.whichDates}</Typography>
              <DatesPicker onChange={setPickedDates} />
              <Typography variant="body2" color="text.secondary">
                {pickedDates.length
                  ? text.pickedDates(pickedDates.length, formatStart(pickedDates[0].from), props.target.type)
                  : text.tapDays}
              </Typography>
            </>
          ) : (
            <>
          <Typography variant="subtitle1">{text.starts}</Typography>
          <StartChips
            value={from}
            onPick={(picked) => {
              setFrom(picked);
              const now = Date.now() / 1000;
              const fits = until !== undefined && until > (picked ?? now) && until <= Math.max(picked ?? 0, now) + maxActivationDays * daySeconds;
              if (!fits) setUntil(untilPresets(picked)[0].until);
            }}
          />
          <Typography variant="subtitle1">{text.untilWhen}</Typography>
          <UntilChips from={from} value={until} onPick={setUntil} />
          <Typography variant="body2" color="text.secondary">
            {until
              ? from
                ? text.onMapFromGoneAfter(formatStart(from), formatUntil(until))
                : text.goneAfter(formatUntil(until))
              : text.pickDay}
          </Typography>
            </>
          )}
          {mode === 'named' && (
            <FormControlLabel
              control={<Checkbox size="small" checked={remind} onChange={(e) => setRemindChoice(e.target.checked)} />}
              label={<Typography variant="body2">{several ? text.emailBeforeLast : text.emailBeforeEnd}</Typography>}
            />
          )}
          <Stack direction="row" spacing={1}>
            <Button fullWidth variant="outlined" sx={{ bgcolor: '#fff' }} onClick={() => setStep(undefined)}>
              {text.cancel}
            </Button>
            <Button
              fullWidth
              variant="contained"
              color="active"
              startIcon={<SensorsIcon />}
              disabled={busy || (mode === 'named' && several ? pickedDates.length === 0 : !until)}
              onClick={onActivate}
            >
              {text.activate}
            </Button>
          </Stack>
        </Section>
      </>
    );
  }

  if (step === 'done' && doneUntil) {
    return (
      <Section active>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <Box sx={{ width: 40, height: 40, borderRadius: '50%', bgcolor: ui.active, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
            <CheckIcon sx={{ color: ui.onActive }} />
          </Box>
          <Box>
            <Typography variant="h5">
              {doneDates
                ? text.datesSet(doneDates, formatStart(doneFrom!))
                : doneFrom && doneFrom > Date.now() / 1000
                ? text.startsUntil(formatStart(doneFrom), formatUntil(doneUntil))
                : text.activeUntil(formatUntil(doneUntil))}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {doneDates ? text.eachDateOnMap : doneFrom && doneFrom > Date.now() / 1000 ? text.onMapWhenStarts : text.onMapWithinMinute}
              {mode === 'named' ? text.withYourName : text.anonymously}
            </Typography>
          </Box>
        </Stack>
        <Stack direction="row" spacing={1}>
          <Tile icon={<LinkIcon />} title={text.shareLink} line={text.otherPhoneOrCrew} onClick={onShare} />
        </Stack>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', color: 'text.secondary' }}>
          <LockIcon sx={{ fontSize: 14 }} />
          <Typography variant="caption">{text.browserKeepsLink}</Typography>
        </Stack>
        <Button
          variant="contained"
          onClick={() => {
            setStep(undefined);
            changed(mode === 'named', () =>
              doneFrom !== undefined && doneUntil !== undefined && link
                ? { from: doneFrom, until: doneUntil, activatedAt: link.activatedAt, fromDates: false }
                : undefined,
            );
          }}
        >
          {text.done}
        </Button>
      </Section>
    );
  }

  if (!activation) {
    return (
      <>
        <SignInDialog />
        {dialog}
        {datesField}
        <Stack spacing={0.5}>
          <Button variant="contained" color="active" fullWidth startIcon={<SensorsIcon />} onClick={onActivateClicked}>
            {text.activate}
          </Button>
          <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
            {text.riggedNow(props.target.type)}
          </Typography>
        </Stack>
      </>
    );
  }

  const scheduled = activation.from > Date.now() / 1000;

  return (
    <>
    <Section active>
      <Box>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          {scheduled ? (
            <Chip label={text.scheduled} size="small" sx={{ bgcolor: ui.blue, color: ui.onBlue, fontWeight: 600 }} />
          ) : (
            <Chip label={text.active} size="small" color="active" />
          )}
          <Typography variant="body2Bold">
            {scheduled ? text.fromUntil(formatStart(activation.from), formatUntil(activation.until)) : text.until(formatUntil(activation.until))}
          </Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {text.activatedAgo(props.target.type, formatActivatedAgo(activation.activatedAt))}
          {activation.activatedBy ? text.by(activation.activatedBy) : ''}
          {code ? text.youHaveLink : activationAuth ? text.youActivated : ''}
        </Typography>
      </Box>
      {activationAuth && step === 'extend' && (
        <>
          <Typography variant="subtitle1">{text.extendUntilQ}</Typography>
          <UntilChips
            from={scheduled ? activation.from : undefined}
            after={activation.until}
            value={extendUntil}
            onPick={setExtendUntil}
          />
          <Typography variant="body2" color="text.secondary">
            {extendUntil ? text.goneAfter(formatUntil(extendUntil)) : text.pickLater}
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button
              fullWidth
              variant="outlined"
              sx={{ bgcolor: '#fff' }}
              onClick={() => {
                setStep(undefined);
                setExtendUntil(undefined);
              }}
            >
              {text.cancel}
            </Button>
            <Button
              fullWidth
              variant="contained"
              color="active"
              disabled={busy || !extendUntil}
              onClick={() => extendUntil && onExtend(extendUntil)}
            >
              {text.extend}
            </Button>
          </Stack>
        </>
      )}
      {activationAuth && step === 'confirmDeactivate' && (
        <>
          <Typography variant="subtitle1">{fromDates ? text.deactivateForDateQ : text.deactivateQ}</Typography>
          <Typography variant="body2" color="text.secondary">
            {fromDates ? text.otherDatesStay : code ? text.linkStops : text.goneFromMap}
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button fullWidth variant="outlined" sx={{ bgcolor: '#fff' }} onClick={() => setStep(undefined)}>
              {text.keep}
            </Button>
            <Button fullWidth variant="contained" color="active" disabled={busy} onClick={onDeactivate}>
              {text.deactivate}
            </Button>
          </Stack>
        </>
      )}
      {activationAuth && !step && (
        <>
          {nudgeToExtend(activation.from, activation.until) && (
            <Typography variant="body2" sx={{ color: ui.activeInk, fontWeight: 500 }}>
              {text.endsStillUp(formatUntil(activation.until))}
            </Typography>
          )}
          <Stack direction="row" spacing={1}>
            <Button fullWidth variant="outlined" sx={{ bgcolor: '#fff' }} onClick={() => setStep('extend')}>
              {text.extend}
            </Button>
            <Button fullWidth variant="outlined" sx={{ bgcolor: '#fff' }} onClick={() => setStep('confirmDeactivate')}>
              {text.deactivate}
            </Button>
          </Stack>
          {ownOnce && !fromDates && (
            <FormControlLabel
              control={
                <Checkbox
                  size="small"
                  checked={ownOnce.remind}
                  onChange={(e) => run(async () => {
                    await setRemind(props.target, 'once', e.target.checked);
                    refetchMine();
                  })}
                />
              }
              label={<Typography variant="body2">{text.emailBeforeEnd}</Typography>}
            />
          )}
          {manageLink && (
            <Button size="small" startIcon={<ShareIcon />} sx={{ alignSelf: 'flex-start' }} onClick={onShare}>
              {text.shareManageLink}
            </Button>
          )}
        </>
      )}
    </Section>
    {datesField}
    </>
  );
};
