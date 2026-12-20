import React from 'react';

import HistoryIcon from '@mui/icons-material/History';
import Button from '@mui/material/Button';
import Timeline from '@mui/lab/Timeline';
import TimelineConnector from '@mui/lab/TimelineConnector';
import TimelineContent from '@mui/lab/TimelineContent';
import TimelineDot from '@mui/lab/TimelineDot';
import TimelineItem from '@mui/lab/TimelineItem';
import TimelineSeparator from '@mui/lab/TimelineSeparator';
import { Box, Chip, FormControlLabel, Link, Stack, Switch, Typography } from '@mui/material';

import { activityApi } from 'app/api/activity-api';
import { format } from 'date-fns';
import { dateLocale } from 'dateLocale';
import { ChangelogText } from './ChangelogText';

import { LoadingIndicator } from '../LoadingIndicator';
import { FeatureDetailFieldLayout } from './DetailFieldLayout';
import { ChangelogActionIcon } from './FeatureHistoryField';
import { withoutActivationsNearNamedChanges } from 'app/components/LineActivation/activationTimes';
import { messages } from 'i18n';

const text = messages({
  all: { en: 'All', es: 'Todo', fr: 'Tout', pt: 'Tudo' },
  lines: { en: 'Lines', es: 'Líneas', fr: 'Lignes', pt: 'Linhas' },
  spots: { en: 'Spots', es: 'Spots', fr: 'Spots', pt: 'Spots' },
  guides: { en: 'Guides', es: 'Guías', fr: 'Guides', pt: 'Guias' },
  groups: { en: 'Groups', es: 'Grupos', fr: 'Groupes', pt: 'Grupos' },
  newOnly: { en: 'New only', es: 'Solo nuevos', fr: 'Nouveautés seulement', pt: 'Só novos' },
  globalHistory: { en: 'Global History', es: 'Historial global', fr: 'Historique global', pt: 'Histórico global' },
  noActivity: {
    en: 'No activity yet.',
    es: 'Todavía no hay actividad.',
    fr: "Pas encore d'activité.",
    pt: 'Ainda não há atividade.',
  },
  loadMore: { en: 'Load more', es: 'Cargar más', fr: 'Afficher plus', pt: 'Carregar mais' },
});

interface Props {
  onChangelogClick: (featureId: string, featureType: SlacklineMapFeatureType) => void;
  onChangelogHover: (featureId?: string, featureType?: SlacklineMapFeatureType) => void;
}

const typeFilters = [
  { label: text.all, type: undefined },
  { label: text.lines, type: 'line' },
  { label: text.spots, type: 'spot' },
  { label: text.guides, type: 'guide' },
  { label: text.groups, type: 'group' },
];

export const ActivityHistoryField = (props: Props) => {
  const [cursor, setCursor] = React.useState<string>();
  const [type, setType] = React.useState<string>();
  const [createdOnly, setCreatedOnly] = React.useState(false);

  const { data: changelogs, isFetching } = activityApi.useGetActivityChangelogsQuery({
    cursor,
    type,
    createdOnly,
  });

  const changeFilter = (next: { type?: string; createdOnly?: boolean }) => {
    setCursor(undefined);
    if ('type' in next) setType(next.type);
    if (next.createdOnly !== undefined) setCreatedOnly(next.createdOnly);
  };

  const filters = (
    <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', alignItems: 'center', rowGap: 0.5 }}>
      {typeFilters.map((f) => (
        <Chip
          key={f.label}
          label={f.label}
          size="small"
          color={type === f.type ? 'primary' : 'default'}
          onClick={() => changeFilter({ type: f.type })}
        />
      ))}
      <FormControlLabel
        sx={{ ml: 1 }}
        control={
          <Switch
            size="small"
            checked={createdOnly}
            onChange={(e) => changeFilter({ createdOnly: e.target.checked })}
          />
        }
        label={<Typography variant="body2">{text.newOnly}</Typography>}
      />
    </Stack>
  );

  const onChangelogClick = (featureId: string, featureType: SlacklineMapFeatureType) => {
    props.onChangelogClick(featureId, featureType);
  };

  const onChangelogHover = (featureId?: string, featureType?: SlacklineMapFeatureType) => {
    props.onChangelogHover(featureId, featureType);
  };

  return (
    <FeatureDetailFieldLayout icon={<HistoryIcon />} header={text.globalHistory}>
      {filters}
      {!changelogs ? (
        isFetching ? (
          <LoadingIndicator />
        ) : null
      ) : (
        <Box>
          <Timeline
            sx={{
              p: 0,
              m: 0,
              '& .MuiTimelineItem-missingOppositeContent:before': {
                display: 'none',
              },
            }}
          >
            {withoutActivationsNearNamedChanges(changelogs.items).map((changelog, index) => (
              <TimelineItem key={`${changelog.featureType}:${changelog.featureId}:${changelog.actionType}:${changelog.date}`}>
                <TimelineSeparator>
                  {index !== 0 && <TimelineConnector />}
                  <TimelineDot color="primary">
                    <ChangelogActionIcon type={changelog.actionType} />
                  </TimelineDot>
                  <TimelineConnector />
                </TimelineSeparator>
                <TimelineContent sx={{}}>
                  <Typography
                    variant="body2"
                    sx={{
                      fontSize: '0.8rem',
                      color: (t) => t.palette.text.secondary,
                    }}
                  >
                    {format(new Date(changelog.date), 'PPp', { locale: dateLocale })}
                  </Typography>
                  <Link
                    component="button"
                    variant="body2"
                    color="text.primary"
                    onClick={() => onChangelogClick(changelog.featureId, changelog.featureType)}
                    onMouseOver={() => onChangelogHover(changelog.featureId, changelog.featureType)}
                    onMouseOut={() => onChangelogHover()}
                    sx={{
                      textAlign: 'left',
                    }}
                  >
                    <ChangelogText changelog={changelog} scope="global" />
                  </Link>
                </TimelineContent>
              </TimelineItem>
            ))}
            {withoutActivationsNearNamedChanges(changelogs.items).length === 0 && (
              <Typography variant="body2" sx={{ color: (t) => t.palette.text.secondary }}>
                {text.noActivity}
              </Typography>
            )}
            {changelogs.pagination.cursor && (
              <Button
                loading={isFetching}
                onClick={() => setCursor(changelogs.pagination.cursor)}
                variant="text"
              >
                {text.loadMore}
              </Button>
            )}
          </Timeline>
        </Box>
      )}
    </FeatureDetailFieldLayout>
  );
};
