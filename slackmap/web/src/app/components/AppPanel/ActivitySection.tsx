import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Avatar, AvatarGroup, Box, Button, ButtonBase, Collapse, Stack, Typography } from '@mui/material';

import { activityApi } from 'app/api/activity-api';
import { getActivePoints, useMapDataVersion } from 'app/api/geojson-data';
import { lineApi } from 'app/api/line-api';
import { spotApi } from 'app/api/spot-api';
import { ChangelogActionIcon } from 'app/components/FeatureDetailFields/FeatureHistoryField';
import { formatUntil } from 'app/components/LineActivation/activationTimes';
import { appActions } from 'app/slices/app';
import { formatDistanceToNowStrict } from 'date-fns';
import { dateLocale } from 'dateLocale';
import { ChangelogText } from 'app/components/FeatureDetailFields/ChangelogText';
import { messages } from 'i18n';
import { ui } from 'styles/theme/ui';

import { PanelRow, SectionTitle, flagUrl, useHighlight } from './PanelRow';
import { withoutActivationsNearNamedChanges } from 'app/components/LineActivation/activationTimes';

const text = messages({
  noName: { en: 'No name', es: 'Sin nombre', fr: 'Sans nom', pt: 'Sem nome' },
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
  activeNow: { en: 'Active now', es: 'Activo ahora', fr: 'Actif en ce moment', pt: 'Ativo agora' },
  nothingActive: {
    en: 'Nothing is active right now. Rigging? Open the line or spot on the map and tap Activate.',
    es: 'No hay nada activo ahora mismo. ¿Estás montando? Abre la línea o el spot en el mapa y toca Activar.',
    fr: "Rien n'est actif en ce moment. Vous installez ? Ouvrez la ligne ou le spot sur la carte et touchez Activer.",
    pt: 'Nada está ativo agora. Montando? Abra a linha ou o spot no mapa e toque em Ativar.',
  },
  latestChanges: {
    en: 'Latest changes',
    es: 'Últimos cambios',
    fr: 'Dernières modifications',
    pt: 'Últimas alterações',
  },
  showMore: { en: 'Show more', es: 'Ver más', fr: 'Voir plus', pt: 'Ver mais' },
  topContributors: {
    en: 'Top contributors',
    es: 'Principales colaboradores',
    fr: 'Principaux contributeurs',
    pt: 'Principais colaboradores',
  },
  topContributorsInfo: {
    en: 'Most lines, spots and guides created or updated in the last 12 months.',
    es: 'Más líneas, spots y guías creados o actualizados en los últimos 12 meses.',
    fr: 'Le plus de lignes, spots et guides créés ou mis à jour au cours des 12 derniers mois.',
    pt: 'Mais linhas, spots e guias criados ou atualizados nos últimos 12 meses.',
  },
  contributions: {
    en: (added: number, updated: number) => `${added} created · ${updated} updated`,
    es: (added: number, updated: number) => `${added} creados · ${updated} actualizados`,
    fr: (added: number, updated: number) => `${added} créés · ${updated} mis à jour`,
    pt: (added: number, updated: number) => `${added} criados · ${updated} atualizados`,
  },
});

type ActiveFeature = Awaited<ReturnType<typeof getActivePoints>>[number];

const ActiveRow = (props: { feature: ActiveFeature; onOpen: () => void }) => {
  const isSpot = props.feature.type === 'spot';
  const line = lineApi.useGetLineDetailsQuery(props.feature.id, { skip: isSpot });
  const spot = spotApi.useGetSpotDetailsQuery(props.feature.id, { skip: !isSpot });
  const data = isSpot ? spot.data : line.data;
  const highlight = useHighlight();
  return (
    <PanelRow
      accent={ui.active}
      title={data ? data.name || text.noName : '…'}
      subtitle={(isSpot ? text.spotUntil : text.until)(formatUntil(props.feature.activeUntil))}
      flag={props.feature.country}
      trailing={isSpot ? undefined : props.feature.length}
      onClick={props.onOpen}
      onHover={(on) => highlight(on ? props.feature.id : undefined, props.feature.type)}
    />
  );
};

export const ActiveNowSection = (props: { onNavigate?: () => void }) => {
  const navigate = useNavigate();
  const [features, setFeatures] = useState<ActiveFeature[]>();
  const dataVersion = useMapDataVersion('features');

  useEffect(() => {
    const load = () => getActivePoints().then(setFeatures);
    load();
    const timer = setInterval(load, 60_000);
    return () => clearInterval(timer);
  }, [dataVersion]);

  return (
    <Box>
      <SectionTitle title={text.activeNow} count={features?.length} />
      {features?.length === 0 && (
        <Typography variant="body2" sx={{ color: 'text.secondary', py: 1 }}>
          {text.nothingActive}
        </Typography>
      )}
      {features?.map((feature) => (
        <ActiveRow
          key={`${feature.type}:${feature.id}`}
          feature={feature}
          onOpen={() => {
            navigate(`/${feature.type}/${feature.id}`);
            props.onNavigate?.();
          }}
        />
      ))}
    </Box>
  );
};

export const LatestChangesSection = (props: { onNavigate?: () => void }) => {
  const navigate = useNavigate();
  const highlight = useHighlight();
  const [cursor, setCursor] = useState<string>();
  const { data: changelogs, isFetching } = activityApi.useGetActivityChangelogsQuery({ cursor });

  return (
    <Box>
      <SectionTitle title={text.latestChanges} />
      {withoutActivationsNearNamedChanges(changelogs?.items ?? []).map((changelog) => (
        <PanelRow
          key={`${changelog.featureType}:${changelog.featureId}:${changelog.actionType}:${changelog.date}`}
          icon={<ChangelogActionIcon type={changelog.actionType} />}
          title={<span><ChangelogText changelog={changelog} scope="global" /></span>}
          subtitle={formatDistanceToNowStrict(new Date(changelog.date), { addSuffix: true, locale: dateLocale })}
          multiline
          onClick={() => {
            navigate(
              changelog.featureType === 'group'
                ? `/communities/group/${changelog.featureId}`
                : `/${changelog.featureType}/${changelog.featureId}`,
            );
            props.onNavigate?.();
          }}
          onHover={(on) =>
            highlight(on ? changelog.featureId : undefined, changelog.featureType as SlacklineMapFeatureType)
          }
        />
      ))}
      {changelogs?.pagination?.cursor && (
        <Button
          size="small"
          variant="outlined"
          disabled={isFetching}
          onClick={() => setCursor(changelogs.pagination.cursor)}
          sx={{ mt: 0.5 }}
        >
          {text.showMore}
        </Button>
      )}
    </Box>
  );
};

export const TopContributorsStrip = () => {
  const [open, setOpen] = useState(false);
  const { data: contributors } = activityApi.useGetGlobalContributorsQuery();
  if (!contributors?.items.length) return null;

  return (
    <Box>
      <ButtonBase
        onClick={() => setOpen(!open)}
        sx={{ width: '100%', justifyContent: 'space-between', borderRadius: 1, py: 0.5 }}
      >
        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
          <Typography variant="caption" sx={{ fontSize: 13, fontWeight: 500, color: 'text.secondary' }}>
            {text.topContributors}
          </Typography>
          <ExpandMoreIcon
            fontSize="small"
            sx={{ color: 'text.secondary', transform: open ? 'rotate(180deg)' : undefined }}
          />
        </Stack>
        {!open && (
          <AvatarGroup max={6} sx={{ '& .MuiAvatar-root': { width: 22, height: 22, fontSize: 11, borderColor: ui.blue } }}>
            {contributors.items.slice(0, 6).map((c) => (
              <Avatar key={c.user.fullName} src={c.user.profilePictureUrl} alt={c.user.fullName}>
                {c.user.fullName.charAt(0)}
              </Avatar>
            ))}
          </AvatarGroup>
        )}
      </ButtonBase>
      <Collapse in={open}>
        <Typography variant="caption" component="div" sx={{ color: 'text.secondary', mb: 0.5 }}>
          {text.topContributorsInfo}
        </Typography>
        <Box sx={{ maxHeight: 240, overflowY: 'auto' }}>
          {contributors.items.slice(0, 20).map((c, i) => (
            <Stack
              key={c.user.fullName}
              direction="row"
              spacing={1}
              sx={{ alignItems: 'center', py: 0.5, borderBottom: '1px solid', borderColor: 'divider' }}
            >
              <Typography variant="caption" sx={{ width: 16, color: 'text.secondary' }}>
                {i + 1}
              </Typography>
              <Avatar src={c.user.profilePictureUrl} sx={{ width: 24, height: 24, fontSize: 11 }}>
                {c.user.fullName.charAt(0)}
              </Avatar>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                  {c.user.fullName}
                </Typography>
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                  {c.user.countryCode && (
                    <Avatar src={flagUrl(c.user.countryCode)} sx={{ width: 12, height: 12, bgcolor: 'transparent' }} />
                  )}
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {text.contributions(c.added, c.updated)}
                  </Typography>
                </Stack>
              </Box>
            </Stack>
          ))}
        </Box>
      </Collapse>
    </Box>
  );
};
