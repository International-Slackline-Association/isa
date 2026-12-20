import { useNavigate } from 'react-router';

import EventRepeatIcon from '@mui/icons-material/EventRepeat';
import FollowTheSignsIcon from '@mui/icons-material/FollowTheSigns';
import PlaceIcon from '@mui/icons-material/Place';
import ScheduleIcon from '@mui/icons-material/Schedule';
import TimelineIcon from '@mui/icons-material/Timeline';
import { Box, Typography } from '@mui/material';

import { meApi } from 'app/api/me-api';
import { LoadingIndicator } from 'app/components/LoadingIndicator';
import { formatStart, formatUntil } from 'app/components/LineActivation/activationTimes';
import { formatDistanceToNowStrict } from 'date-fns';
import { dateLocale } from 'dateLocale';
import { messages } from 'i18n';
import { ui } from 'styles/theme/ui';

import { PanelRow, SectionTitle, useHighlight } from './PanelRow';

const text = messages({
  yourActivations: {
    en: 'Your activations',
    es: 'Tus activaciones',
    fr: 'Vos activations',
    pt: 'Suas ativações',
  },
  noActivations: {
    en: 'Nothing active or planned with your name. Activate a line or spot with your name and it shows here.',
    es: 'Nada activo ni planeado con tu nombre. Activa una línea o un spot con tu nombre y aparecerá aquí.',
    fr: 'Rien d’actif ou de prévu à votre nom. Activez une ligne ou un spot à votre nom et il apparaîtra ici.',
    pt: 'Nada ativo ou planejado com seu nome. Ative uma linha ou um spot com seu nome e ele aparece aqui.',
  },
  noName: { en: 'No name', es: 'Sin nombre', fr: 'Sans nom', pt: 'Sem nome' },
  datesFrom: {
    en: (start: string) => `Dates from ${start}`,
    es: (start: string) => `Fechas desde ${start}`,
    fr: (start: string) => `Dates à partir de ${start}`,
    pt: (start: string) => `Datas a partir de ${start}`,
  },
  spotDatesFrom: {
    en: (start: string) => `Spot, dates from ${start}`,
    es: (start: string) => `Spot, fechas desde ${start}`,
    fr: (start: string) => `Spot, dates à partir de ${start}`,
    pt: (start: string) => `Spot, datas a partir de ${start}`,
  },
  until: {
    en: (until: string) => `until ${until}`,
    es: (until: string) => `hasta ${until}`,
    fr: (until: string) => `jusqu'à ${until}`,
    pt: (until: string) => `até ${until}`,
  },
  spotUntil: {
    en: (until: string) => `Spot, until ${until}`,
    es: (until: string) => `Spot, hasta ${until}`,
    fr: (until: string) => `Spot, jusqu'à ${until}`,
    pt: (until: string) => `Spot, até ${until}`,
  },
  from: {
    en: (start: string) => `from ${start}`,
    es: (start: string) => `desde ${start}`,
    fr: (start: string) => `à partir de ${start}`,
    pt: (start: string) => `a partir de ${start}`,
  },
  spotFrom: {
    en: (start: string) => `Spot, from ${start}`,
    es: (start: string) => `Spot, desde ${start}`,
    fr: (start: string) => `Spot, à partir de ${start}`,
    pt: (start: string) => `Spot, a partir de ${start}`,
  },
  yourFeatures: {
    en: 'Your lines and spots',
    es: 'Tus líneas y spots',
    fr: 'Vos lignes et spots',
    pt: 'Suas linhas e spots',
  },
  noFeatures: {
    en: 'Lines, spots and access guides you add to the map show here.',
    es: 'Las líneas, spots y guías de acceso que agregues al mapa aparecen aquí.',
    fr: 'Les lignes, spots et guides d’accès que vous ajoutez à la carte apparaissent ici.',
    pt: 'As linhas, spots e guias de acesso que você adicionar ao mapa aparecem aqui.',
  },
  accessGuide: {
    en: 'Access guide',
    es: 'Guía de acceso',
    fr: 'Guide d’accès',
    pt: 'Guia de acesso',
  },
  lineAdded: {
    en: (ago: string) => `Line · added ${ago}`,
    es: (ago: string) => `Línea · agregada ${ago}`,
    fr: (ago: string) => `Ligne · ajoutée ${ago}`,
    pt: (ago: string) => `Linha · adicionada ${ago}`,
  },
  spotAdded: {
    en: (ago: string) => `Spot · added ${ago}`,
    es: (ago: string) => `Spot · agregado ${ago}`,
    fr: (ago: string) => `Spot · ajouté ${ago}`,
    pt: (ago: string) => `Spot · adicionado ${ago}`,
  },
  guideAdded: {
    en: (ago: string) => `Access guide · added ${ago}`,
    es: (ago: string) => `Guía de acceso · agregada ${ago}`,
    fr: (ago: string) => `Guide d’accès · ajouté ${ago}`,
    pt: (ago: string) => `Guia de acesso · adicionado ${ago}`,
  },
});

export const ProfileSection = (props: { onNavigate?: () => void }) => {
  const navigate = useNavigate();
  const highlight = useHighlight();
  const { data } = meApi.useGetMyActivationsQuery(undefined, { refetchOnMountOrArgChange: true });
  const { data: owned } = meApi.useGetMyFeaturesQuery(undefined, { refetchOnMountOrArgChange: true });
  const features = owned?.features;
  const activations = data?.activations;
  const now = Date.now() / 1000;

  if (!activations || !features) return <LoadingIndicator />;

  return (
    <Box>
      <SectionTitle title={text.yourActivations} count={activations?.length} />
      {activations?.length === 0 && (
        <Typography variant="body2" sx={{ color: 'text.secondary', py: 1 }}>
          {text.noActivations}
        </Typography>
      )}
      {activations?.map((a) => {
        const active = a.kind === 'once' && a.from <= now;
        return (
          <PanelRow
            key={`${a.featureType}:${a.featureId}:${a.kind}`}
            accent={active ? ui.active : undefined}
            icon={active ? undefined : a.kind === 'dates' ? <EventRepeatIcon /> : <ScheduleIcon />}
            title={a.name || text.noName}
            subtitle={
              a.kind === 'dates'
                ? (a.featureType === 'spot' ? text.spotDatesFrom : text.datesFrom)(formatStart(a.from))
                : active
                  ? (a.featureType === 'spot' ? text.spotUntil : text.until)(formatUntil(a.until))
                  : (a.featureType === 'spot' ? text.spotFrom : text.from)(formatStart(a.from))
            }
            onHover={(on) => highlight(on ? a.featureId : undefined, a.featureType)}
            onClick={() => {
              navigate(`/${a.featureType}/${a.featureId}`, { state: { from: '/me' } });
              props.onNavigate?.();
            }}
          />
        );
      })}
      <SectionTitle title={text.yourFeatures} count={features?.length} />
      {features?.length === 0 && (
        <Typography variant="body2" sx={{ color: 'text.secondary', py: 1 }}>
          {text.noFeatures}
        </Typography>
      )}
      {features?.map((f) => (
        <PanelRow
          key={`${f.featureType}:${f.featureId}`}
          icon={f.featureType === 'line' ? <TimelineIcon /> : f.featureType === 'spot' ? <PlaceIcon /> : <FollowTheSignsIcon />}
          title={f.name || (f.featureType === 'guide' ? text.accessGuide : text.noName)}
          subtitle={(f.featureType === 'guide' ? text.guideAdded : f.featureType === 'spot' ? text.spotAdded : text.lineAdded)(
            formatDistanceToNowStrict(new Date(f.createdDateTime), { addSuffix: true, locale: dateLocale }),
          )}
          onHover={(on) => highlight(on ? f.featureId : undefined, f.featureType)}
          onClick={() => {
            navigate(`/${f.featureType}/${f.featureId}`, { state: { from: '/me' } });
            props.onNavigate?.();
          }}
        />
      ))}
    </Box>
  );
};
