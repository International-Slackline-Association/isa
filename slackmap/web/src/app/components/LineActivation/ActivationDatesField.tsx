import { useState } from 'react';
import { useDispatch } from 'react-redux';

import EventRepeatIcon from '@mui/icons-material/EventRepeat';
import ShareIcon from '@mui/icons-material/Share';
import { Button, Checkbox, FormControlLabel, Stack, Typography } from '@mui/material';

import { MyActivation } from 'app/api/me-api';
import { format } from 'date-fns';
import { dateLocale } from 'dateLocale';
import { messages } from 'i18n';
import { ui } from 'styles/theme/ui';
import { showErrorNotification, showInfoNotification, showSuccessNotification } from 'utils';

import { DatesPicker } from './DatesPicker';
import { ActivationDate, ActivationError, ActivationTarget, ManageAuth, changeDates, manageLinkOf, setRemind, stopDates } from './activationApi';

const text = messages({
  datesSaved: { en: 'Dates saved', es: 'Fechas guardadas', fr: 'Dates enregistrées', pt: 'Datas salvas' },
  datesRemoved: { en: 'Dates removed', es: 'Fechas eliminadas', fr: 'Dates supprimées', pt: 'Datas removidas' },
  shareTitle: {
    en: 'SlackMap manage link',
    es: 'Enlace de gestión de SlackMap',
    fr: 'Lien de gestion SlackMap',
    pt: 'Link de gerenciamento do SlackMap',
  },
  shareText: {
    en: 'Manage these dates on SlackMap',
    es: 'Gestiona estas fechas en SlackMap',
    fr: 'Gérez ces dates sur SlackMap',
    pt: 'Gerencie estas datas no SlackMap',
  },
  linkCopied: {
    en: 'Manage link copied',
    es: 'Enlace de gestión copiado',
    fr: 'Lien de gestion copié',
    pt: 'Link de gerenciamento copiado',
  },
  next: {
    en: (day: string, from: string, until: string) => `Next: ${day}, ${from}–${until}`,
    es: (day: string, from: string, until: string) => `Próxima: ${day}, ${from}–${until}`,
    fr: (day: string, from: string, until: string) => `Prochaine : ${day}, ${from}–${until}`,
    pt: (day: string, from: string, until: string) => `Próxima: ${day}, ${from}–${until}`,
  },
  noMore: {
    en: 'No more dates after this one',
    es: 'No hay más fechas después de esta',
    fr: 'Plus aucune date après celle-ci',
    pt: 'Não há mais datas depois desta',
  },
  moreDates: {
    en: (n: number) => `${n} more date${n > 1 ? 's' : ''}`,
    es: (n: number) => `${n} fecha${n > 1 ? 's' : ''} más`,
    fr: (n: number) => `${n} autre${n > 1 ? 's' : ''} date${n > 1 ? 's' : ''}`,
    pt: (n: number) => `mais ${n} data${n > 1 ? 's' : ''}`,
  },
  lastDate: { en: 'The last date', es: 'La última fecha', fr: 'La dernière date', pt: 'A última data' },
  by: {
    en: (name: string) => ` · by ${name}`,
    es: (name: string) => ` · por ${name}`,
    fr: (name: string) => ` · par ${name}`,
    pt: (name: string) => ` · por ${name}`,
  },
  youHaveLink: {
    en: ' · you have the manage link',
    es: ' · tienes el enlace de gestión',
    fr: ' · vous avez le lien de gestion',
    pt: ' · você tem o link de gerenciamento',
  },
  youSetThem: {
    en: ' · you set them',
    es: ' · las fijaste tú',
    fr: ' · vous les avez fixées',
    pt: ' · você as definiu',
  },
  failed: { en: 'Something went wrong', es: 'Algo salió mal', fr: 'Une erreur est survenue', pt: 'Algo deu errado' },
  cancel: { en: 'Cancel', es: 'Cancelar', fr: 'Annuler', pt: 'Cancelar' },
  saveDates: { en: 'Save dates', es: 'Guardar fechas', fr: 'Enregistrer les dates', pt: 'Salvar datas' },
  removeAll: {
    en: 'Remove all dates?',
    es: '¿Eliminar todas las fechas?',
    fr: 'Supprimer toutes les dates ?',
    pt: 'Remover todas as datas?',
  },
  staysUntilEnd: {
    en: 'A date that is on the map now stays until it ends.',
    es: 'Una fecha que ya está en el mapa se queda hasta que termine.',
    fr: 'Une date déjà sur la carte y reste jusqu’à sa fin.',
    pt: 'Uma data que já está no mapa fica até terminar.',
  },
  keep: { en: 'Keep', es: 'Mantener', fr: 'Garder', pt: 'Manter' },
  removeDates: { en: 'Remove dates', es: 'Eliminar fechas', fr: 'Supprimer les dates', pt: 'Remover datas' },
  editDates: { en: 'Edit dates', es: 'Editar fechas', fr: 'Modifier les dates', pt: 'Editar datas' },
  emailBeforeLast: {
    en: 'Email me before my last date',
    es: 'Envíame un email antes de mi última fecha',
    fr: 'M’envoyer un e-mail avant ma dernière date',
    pt: 'Me envie um e-mail antes da minha última data',
  },
  shareLink: {
    en: 'Share manage link',
    es: 'Compartir enlace de gestión',
    fr: 'Partager le lien de gestion',
    pt: 'Compartilhar link de gerenciamento',
  },
});

export type PublicDates = { dates: ActivationDate[]; activatedAt: number; activatedBy?: string };

type Step = 'edit' | 'confirmStop';

const timeOf = (seconds: number) => format(new Date(seconds * 1000), 'HH:mm');

export const ActivationDatesField = (props: {
  target: ActivationTarget;
  dates?: PublicDates;
  link?: { code: string; activatedAt: number };
  own?: MyActivation;
  // False while one of the dates is the current activation: the card above already shows it.
  showNext: boolean;
  onChanged: () => void;
}) => {
  const dispatch = useDispatch();
  const [step, setStep] = useState<Step>();
  const [edited, setEdited] = useState<ActivationDate[]>([]);
  const [busy, setBusy] = useState(false);

  const dates = props.dates;
  if (!dates) return null;

  const now = Date.now() / 1000;
  const upcoming = dates.dates.filter((d) => (props.showNext ? d.until > now : d.from > now));
  const ownsLink = props.link?.activatedAt === dates.activatedAt;
  const auth: ManageAuth | undefined = ownsLink ? { code: props.link!.code } : props.own ? 'owner' : undefined;

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      dispatch(showErrorNotification(error instanceof ActivationError ? error.text : text.failed));
    } finally {
      setBusy(false);
    }
  };

  const onSave = () =>
    run(async () => {
      await changeDates(props.target, auth!, edited);
      setStep(undefined);
      dispatch(showSuccessNotification(text.datesSaved));
      props.onChanged();
    });

  const onStop = () =>
    run(async () => {
      await stopDates(props.target, auth!);
      setStep(undefined);
      dispatch(showSuccessNotification(text.datesRemoved));
      props.onChanged();
    });

  const onShare = async () => {
    if (!ownsLink) return;
    const url = manageLinkOf(props.target, props.link!);
    try {
      if (navigator.share) {
        await navigator.share({ title: text.shareTitle, text: text.shareText, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      dispatch(showInfoNotification(text.linkCopied));
    } catch {}
  };

  const next = upcoming[0];

  return (
    <Stack spacing={1.25} sx={{ borderRadius: '14px', p: 1.5, bgcolor: ui.fill }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <EventRepeatIcon sx={{ fontSize: 20, color: ui.activeInk }} />
        <Typography variant="body2Bold">
          {next
            ? text.next(format(new Date(next.from * 1000), 'EEE d MMM', { locale: dateLocale }), timeOf(next.from), timeOf(next.until))
            : text.noMore}
        </Typography>
      </Stack>
      <Typography variant="body2" color="text.secondary">
        {upcoming.length > 1 ? text.moreDates(upcoming.length - 1) : text.lastDate}
        {dates.activatedBy ? text.by(dates.activatedBy) : ''}
        {ownsLink ? text.youHaveLink : props.own ? text.youSetThem : ''}
      </Typography>

      {auth && step === 'edit' && (
        <>
          <DatesPicker initial={dates.dates.filter((d) => d.until > now)} onChange={setEdited} />
          <Stack direction="row" spacing={1}>
            <Button fullWidth variant="outlined" sx={{ bgcolor: '#fff' }} onClick={() => setStep(undefined)}>
              {text.cancel}
            </Button>
            <Button fullWidth variant="contained" color="active" disabled={busy || edited.length === 0} onClick={onSave}>
              {text.saveDates}
            </Button>
          </Stack>
        </>
      )}

      {auth && step === 'confirmStop' && (
        <>
          <Typography variant="subtitle1">{text.removeAll}</Typography>
          <Typography variant="body2" color="text.secondary">
            {text.staysUntilEnd}
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button fullWidth variant="outlined" sx={{ bgcolor: '#fff' }} onClick={() => setStep(undefined)}>
              {text.keep}
            </Button>
            <Button fullWidth variant="contained" color="active" disabled={busy} onClick={onStop}>
              {text.removeDates}
            </Button>
          </Stack>
        </>
      )}

      {auth && !step && (
        <>
          <Stack direction="row" spacing={1}>
            <Button fullWidth variant="outlined" sx={{ bgcolor: '#fff' }} onClick={() => setStep('edit')}>
              {text.editDates}
            </Button>
            <Button fullWidth variant="outlined" sx={{ bgcolor: '#fff' }} onClick={() => setStep('confirmStop')}>
              {text.removeDates}
            </Button>
          </Stack>
          {props.own && (
            <FormControlLabel
              control={
                <Checkbox
                  size="small"
                  checked={props.own.remind}
                  onChange={(e) =>
                    run(async () => {
                      await setRemind(props.target, 'dates', e.target.checked);
                      props.onChanged();
                    })
                  }
                />
              }
              label={<Typography variant="body2">{text.emailBeforeLast}</Typography>}
            />
          )}
          {ownsLink && (
            <Button size="small" startIcon={<ShareIcon />} sx={{ alignSelf: 'flex-start' }} onClick={onShare}>
              {text.shareLink}
            </Button>
          )}
        </>
      )}
    </Stack>
  );
};
