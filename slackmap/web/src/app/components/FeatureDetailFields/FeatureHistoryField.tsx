import SensorsIcon from '@mui/icons-material/Sensors';
import React from 'react';

import AddCircleIcon from '@mui/icons-material/AddCircle';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import ChangeCircleIcon from '@mui/icons-material/ChangeCircle';
import EditIcon from '@mui/icons-material/Edit';
import HistoryIcon from '@mui/icons-material/History';
import Button from '@mui/material/Button';
import Timeline from '@mui/lab/Timeline';
import TimelineConnector from '@mui/lab/TimelineConnector';
import TimelineContent from '@mui/lab/TimelineContent';
import TimelineDot from '@mui/lab/TimelineDot';
import TimelineItem from '@mui/lab/TimelineItem';
import TimelineSeparator from '@mui/lab/TimelineSeparator';
import { Box, Stack, Typography } from '@mui/material';

import { MapFeatureChangelogAction } from '@server/core/types';
import { featureApi } from 'app/api/feature-api';
import { format } from 'date-fns';
import { dateLocale } from 'dateLocale';
import { ChangelogText } from './ChangelogText';

import { LoadingIndicator } from '../LoadingIndicator';
import { EnabledHistoryTimelineItem } from './CountryHistoryField';
import { FeatureDetailFieldLayout } from './DetailFieldLayout';
import { ContactUserButton } from './FeatureContactField';
import { withoutActivationsNearNamedChanges } from 'app/components/LineActivation/activationTimes';
import { messages } from 'i18n';

const text = messages({
  history: { en: 'History', es: 'Historial', fr: 'Historique', pt: 'Histórico' },
  loadMore: { en: 'Load more', es: 'Cargar más', fr: 'Afficher plus', pt: 'Carregar mais' },
});

interface Props {
  featureId: string;
  featureType: SlacklineMapFeatureType;
  createdDateTime: string;
}

export const ChangelogActionIcon = (props: { type: MapFeatureChangelogAction }) => {
  switch (props.type) {
    case 'created':
      return <AddCircleIcon fontSize="small" />;
    case 'updatedDetails':
      return <EditIcon fontSize="small" />;
    case 'grantedTemporaryEditor':
      return <AdminPanelSettingsIcon fontSize="small" />;
    case 'updatedOwners':
      return <ChangeCircleIcon fontSize="small" />;
    case 'activated':
      return <SensorsIcon fontSize="small" />;
    default:
      return null;
  }
};

export const FeatureHistoryField = (props: Props) => {
  const [cursor, setCursor] = React.useState<string>();

  const { data: changelogs, isFetching } = featureApi.useGetChangelogsQuery({
    id: props.featureId,
    type: props.featureType,
    cursor,
  });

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
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Typography
                      variant="body2"
                      sx={{
                        fontSize: '0.8rem',
                        color: (t) => t.palette.text.secondary,
                      }}
                    >
                      {format(new Date(changelog.date), 'PPp', { locale: dateLocale })}
                    </Typography>
                    {changelog.user?.id && (
                      <ContactUserButton noText contactUserId={changelog.user.id} />
                    )}
                  </Stack>

                  <Typography variant="body2">
                    <ChangelogText changelog={changelog} scope="feature" />
                  </Typography>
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
              props.featureType !== 'group' &&
              new Date(props.createdDateTime) < new Date('2023-05-06') && (
                <EnabledHistoryTimelineItem />
              )
            )}
          </Timeline>
        </Box>
      )}
    </FeatureDetailFieldLayout>
  );
};
