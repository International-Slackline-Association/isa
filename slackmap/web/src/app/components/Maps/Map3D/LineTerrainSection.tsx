import { Box, Typography } from '@mui/material';

import { messages } from 'i18n';

import { estimateNote, LineNumbers, LineNumbersRow, LineProfileChart } from './LineProfile';

const text = messages({
  estimated: {
    en: 'Estimated from terrain',
    es: 'Estimado a partir del terreno',
    fr: 'Estimé à partir du relief',
    pt: 'Estimado a partir do terreno',
  },
});

export const LineTerrainSection = (props: { estimate?: LineNumbers }) => {
  if (!props.estimate) return null;
  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Typography variant="overline" sx={{ color: 'text.secondary', lineHeight: 1.4 }}>
        {text.estimated}
      </Typography>
      <LineNumbersRow numbers={props.estimate} />
      <LineProfileChart numbers={props.estimate} />
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {estimateNote(props.estimate)}
      </Typography>
    </Box>
  );
};
