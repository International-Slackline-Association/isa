import { Box, Typography } from '@mui/material';

import { estimateNote, LineNumbers, LineNumbersRow, LineProfileChart } from './LineProfile';

export const LineTerrainSection = (props: { estimate?: LineNumbers }) => {
  if (!props.estimate) return null;
  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Typography variant="overline" sx={{ color: 'text.secondary', lineHeight: 1.4 }}>
        Estimated from terrain
      </Typography>
      <LineNumbersRow numbers={props.estimate} />
      <LineProfileChart numbers={props.estimate} />
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {estimateNote(props.estimate)}
      </Typography>
    </Box>
  );
};
