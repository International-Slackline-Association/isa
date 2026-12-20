import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router';

import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import TravelExploreIcon from '@mui/icons-material/TravelExplore';
import { Avatar, Box, Button, Stack, Typography } from '@mui/material';

import { activityApi } from 'app/api/activity-api';
import { CloseAndRefreshActions, FeatureCard } from 'app/components/FeatureCard';
import { ActivityHistoryField } from 'app/components/FeatureDetailFields/ActivityHistoryField';
import { FeatureDetailFieldLayout } from 'app/components/FeatureDetailFields/DetailFieldLayout';
import { locale, messages } from 'i18n';
import { trimString } from 'utils';

const text = messages({
  globalActivity: { en: 'Global activity', es: 'Actividad global', fr: 'Activité mondiale', pt: 'Atividade global' },
  topContributors: {
    en: 'Top contributors',
    es: 'Principales colaboradores',
    fr: 'Principaux contributeurs',
    pt: 'Principais colaboradores',
  },
  topContributorsInfo: {
    en: 'The most active contributors of the last 12 months, by lines, spots and guides created and updated. Updated weekly.',
    es: 'Los colaboradores más activos de los últimos 12 meses, según las líneas, spots y guías que crearon y actualizaron. Se actualiza cada semana.',
    fr: 'Les contributeurs les plus actifs des 12 derniers mois, selon les lignes, spots et guides créés et mis à jour. Mis à jour chaque semaine.',
    pt: 'Os colaboradores mais ativos dos últimos 12 meses, pelas linhas, spots e guias criados e atualizados. Atualizado toda semana.',
  },
  contributions: {
    en: (added: number, updated: number) => `${added} created, ${updated} updated`,
    es: (added: number, updated: number) => `${added} creados, ${updated} actualizados`,
    fr: (added: number, updated: number) => `${added} créés, ${updated} mis à jour`,
    pt: (added: number, updated: number) => `${added} criados, ${updated} atualizados`,
  },
  showMore: { en: 'Show more', es: 'Ver más', fr: 'Voir plus', pt: 'Ver mais' },
});

const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
// Throws on a code that is not a region; profiles may hold free text.
const regionName = (code: string) => {
  try {
    return regionNames.of(code);
  } catch {
    return undefined;
  }
};

interface Props {
  onChangelogClick: (featureId: string, featureType: SlacklineMapFeatureType) => void;
  onChangelogHover: (featureId?: string, featureType?: SlacklineMapFeatureType) => void;
}

export const ActivityDetailCard = (props: Props) => {
  const [contributorsDisplayLength, setContributorsDisplayLength] = useState(5);

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { data: contributors, isFetching, refetch } = activityApi.useGetGlobalContributorsQuery();

  const onCloseClicked = () => {
    navigate({ pathname: '/' });
  };

  const onRefreshClicked = () => {
    refetch();
    dispatch(activityApi.util.invalidateTags(['activityContributors', 'activityChangelogs']));
  };

  return (
    <FeatureCard
      loading={isFetching || !contributors}
      avatar={
        <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.light', color: 'primary.main' }}>
          <TravelExploreIcon fontSize="small" />
        </Avatar>
      }
      title={text.globalActivity}
      actions={<CloseAndRefreshActions onClose={onCloseClicked} onRefresh={onRefreshClicked} />}
    >
      {contributors && (
        <>
          <FeatureDetailFieldLayout
            icon={<EmojiEventsIcon />}
            header={text.topContributors}
            subHeader={text.topContributorsInfo}
          >
            <Stack spacing={1.25} sx={{ pt: 0.5 }}>
              {contributors.items.slice(0, contributorsDisplayLength).map((c) => (
                <Stack key={c.user.fullName} direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                  <Avatar src={c.user.profilePictureUrl} sx={{ width: 34, height: 34, fontSize: 14 }}>
                    {c.user.fullName.charAt(0)}
                  </Avatar>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2Bold" noWrap>
                      {c.user.fullName}
                    </Typography>
                    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color: 'text.secondary' }}>
                      {c.user.countryCode && (
                        <Avatar
                          src={`https://hatscripts.github.io/circle-flags/flags/${c.user.countryCode.toLowerCase()}.svg`}
                          sx={{ width: 13, height: 13, bgcolor: 'transparent' }}
                        />
                      )}
                      <Typography variant="caption">
                        {c.user.countryCode && `${trimString(regionName(c.user.countryCode) ?? c.user.countryName, 12)} · `}
                        {text.contributions(c.added, c.updated)}
                      </Typography>
                    </Stack>
                  </Box>
                </Stack>
              ))}
              {contributorsDisplayLength < contributors.items.length && (
                <Button
                  variant="outlined"
                  size="small"
                  sx={{ alignSelf: 'flex-start' }}
                  onClick={() => setContributorsDisplayLength(contributorsDisplayLength + 10)}
                >
                  {text.showMore}
                </Button>
              )}
            </Stack>
          </FeatureDetailFieldLayout>
          <ActivityHistoryField onChangelogClick={props.onChangelogClick} onChangelogHover={props.onChangelogHover} />
        </>
      )}
    </FeatureCard>
  );
};
