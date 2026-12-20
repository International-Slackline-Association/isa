import { Alert, AlertColor, AlertTitle, Box } from '@mui/material';

import { SlacklineRestrictionLevel } from '@server/core/types';
import { Text, messages } from 'i18n';
import { trimString } from 'utils';

const text = messages({
  partial: {
    en: 'Partially restricted access',
    es: 'Acceso parcialmente restringido',
    fr: 'Accès partiellement restreint',
    pt: 'Acesso parcialmente restrito',
  },
  full: {
    en: 'Fully restricted access',
    es: 'Acceso totalmente restringido',
    fr: 'Accès totalement restreint',
    pt: 'Acesso totalmente restrito',
  },
});

interface Props {
  level?: SlacklineRestrictionLevel;
  restrictionInfo?: string;
  trimLength?: number;
}

export const FeatureDetailRestrictionField = (props: Props) => {
  let severity: AlertColor | undefined;
  let warningText: Text | undefined;
  if (!props.level) {
    return null;
  }
  switch (props.level) {
    case 'partial':
      severity = 'warning';
      warningText = text.partial;
      break;
    case 'full':
      severity = 'error';
      warningText = text.full;
      break;
    default:
      break;
  }
  if (!severity) {
    return null;
  }
  return (
    <Box>
      <Alert severity={severity}>
        <AlertTitle sx={{ fontWeight: 600, fontSize: 13.5, mb: 0.25 }}>{warningText}</AlertTitle>
        {trimString(props.restrictionInfo, props.trimLength)}
      </Alert>
    </Box>
  );
};
