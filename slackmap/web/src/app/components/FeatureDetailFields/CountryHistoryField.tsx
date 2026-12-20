import React from 'react';

import HistoryIcon from '@mui/icons-material/History';
import HistoryToggleOffIcon from '@mui/icons-material/HistoryToggleOff';
import Button from '@mui/material/Button';
import Timeline from '@mui/lab/Timeline';
import TimelineConnector from '@mui/lab/TimelineConnector';
import TimelineContent from '@mui/lab/TimelineContent';
import TimelineDot from '@mui/lab/TimelineDot';
import TimelineItem from '@mui/lab/TimelineItem';
import TimelineSeparator from '@mui/lab/TimelineSeparator';
import { Box, Link, Typography } from '@mui/material';

import { countryApi } from 'app/api/country-api';
import { format } from 'date-fns';
import { dateLocale } from 'dateLocale';
import { ChangelogText } from './ChangelogText';

import { LoadingIndicator } from '../LoadingIndicator';
import { FeatureDetailFieldLayout } from './DetailFieldLayout';
import { ChangelogActionIcon } from './FeatureHistoryField';
import { withoutActivationsNearNamedChanges } from 'app/components/LineActivation/activationTimes';
import { messages } from 'i18n';

const text = messages({
  history: { en: 'History', es: 'Historial', fr: 'Historique', pt: 'Histórico' },
  loadMore: { en: 'Load more', es: 'Cargar más', fr: 'Afficher plus', pt: 'Carregar mais' },
  enabledBefore: { en: 'Enabled the', es: 'Se activó el', fr: 'Activation du', pt: 'Ativado o' },
  historyTracking: {
    en: 'History Tracking',
    es: 'registro de historial',
    fr: "suivi de l'historique",
    pt: 'registro de histórico',
  },
  enabledAfter: {
    en: '. Changes after this date will be visible here.',
    es: '. Los cambios posteriores a esta fecha se verán aquí.',
    fr: '. Les modifications après cette date sont visibles ici.',
    pt: '. As alterações após esta data aparecem aqui.',
  },
});

interface Props {
  code: string;
  onChangelogClick: (featureId: string, featureType: SlacklineMapFeatureType) => void;
  onChangelogHover: (featureId?: string, featureType?: SlacklineMapFeatureType) => void;
}

export const EnabledHistoryTimelineItem = () => (
  <TimelineItem>
    <TimelineSeparator>
      <TimelineDot color="primary">
        <HistoryToggleOffIcon fontSize="small" />
      </TimelineDot>
    </TimelineSeparator>
    <TimelineContent sx={{ alignItems: 'center' }}>
      <Typography
        variant="body2"
        sx={{
          fontSize: '0.8rem',
          color: (t) => t.palette.text.secondary,
        }}
      >
        {format(new Date('2023-05-06'), 'PPp', { locale: dateLocale })}
      </Typography>
      <Typography variant="body2">
        {text.enabledBefore} <b>{text.historyTracking}</b>
        {text.enabledAfter}
      </Typography>
    </TimelineContent>
  </TimelineItem>
);

export const CountryHistoryField = (props: Props) => {
  const [cursor, setCursor] = React.useState<string>();

  const { data: changelogs, isFetching } = countryApi.useGetCountryChangelogsQuery({
    code: props.code,
    cursor,
  });

  const onChangelogClick = (featureId: string, featureType: SlacklineMapFeatureType) => {
    props.onChangelogClick(featureId, featureType);
  };

  const onChangelogHover = (featureId?: string, featureType?: SlacklineMapFeatureType) => {
    props.onChangelogHover(featureId, featureType);
  };

  return (
    <FeatureDetailFieldLayout icon={<HistoryIcon />} header={text.history}>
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
                    <ChangelogText changelog={changelog} scope="country" />
                  </Link>
                </TimelineContent>
              </TimelineItem>
            ))}
            {changelogs.pagination.cursor ? (
              <Button
                loading={isFetching}
                onClick={() => setCursor(changelogs.pagination.cursor)}
                variant="text"
              >
                {text.loadMore}
              </Button>
            ) : (
              <EnabledHistoryTimelineItem />
            )}
          </Timeline>
        </Box>
      )}
    </FeatureDetailFieldLayout>
  );
};
