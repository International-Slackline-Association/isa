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
import { ui } from 'styles/theme/ui';

import { PanelRow, SectionTitle, useHighlight } from './PanelRow';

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
      <SectionTitle title="Your activations" count={activations?.length} />
      {activations?.length === 0 && (
        <Typography variant="body2" sx={{ color: 'text.secondary', py: 1 }}>
          Nothing active or planned with your name. Activate a line or spot with your name and it shows here.
        </Typography>
      )}
      {activations?.map((a) => {
        const active = a.kind === 'once' && a.from <= now;
        return (
          <PanelRow
            key={`${a.featureType}:${a.featureId}:${a.kind}`}
            accent={active ? ui.active : undefined}
            icon={active ? undefined : a.kind === 'dates' ? <EventRepeatIcon /> : <ScheduleIcon />}
            title={a.name || `No name`}
            subtitle={
              a.kind === 'dates'
                ? `${a.featureType === 'spot' ? 'Spot, dates' : 'Dates'} from ${formatStart(a.from)}`
                : active
                  ? `${a.featureType === 'spot' ? 'Spot, until' : 'until'} ${formatUntil(a.until)}`
                  : `${a.featureType === 'spot' ? 'Spot, from' : 'from'} ${formatStart(a.from)}`
            }
            onHover={(on) => highlight(on ? a.featureId : undefined, a.featureType)}
            onClick={() => {
              navigate(`/${a.featureType}/${a.featureId}`, { state: { from: '/me' } });
              props.onNavigate?.();
            }}
          />
        );
      })}
      <SectionTitle title="Your lines and spots" count={features?.length} />
      {features?.length === 0 && (
        <Typography variant="body2" sx={{ color: 'text.secondary', py: 1 }}>
          Lines, spots and access guides you add to the map show here.
        </Typography>
      )}
      {features?.map((f) => (
        <PanelRow
          key={`${f.featureType}:${f.featureId}`}
          icon={f.featureType === 'line' ? <TimelineIcon /> : f.featureType === 'spot' ? <PlaceIcon /> : <FollowTheSignsIcon />}
          title={f.name || (f.featureType === 'guide' ? 'Access guide' : 'No name')}
          subtitle={`${f.featureType === 'guide' ? 'Access guide' : f.featureType === 'spot' ? 'Spot' : 'Line'} · added ${formatDistanceToNowStrict(new Date(f.createdDateTime), { addSuffix: true })}`}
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
