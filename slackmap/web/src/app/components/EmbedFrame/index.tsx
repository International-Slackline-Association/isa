import React from 'react';
import { useLocation } from 'react-router';

import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { Box, Button } from '@mui/material';

import { domain } from 'app/api/constants';
import { messages } from 'i18n';
import { shadow } from 'styles/theme/ui';
import { useWindowHeight } from 'utils/hooks/useWindowHeight';

const text = messages({
  slackmap: { en: 'SlackMap', es: 'SlackMap', fr: 'SlackMap', pt: 'SlackMap' },
});

export const EmbedFrame = (props: { children: React.ReactNode }) => {
  const { pathname, search } = useLocation();
  const windowHeight = useWindowHeight();
  return (
    <Box
      sx={{
        position: 'relative',
        height: windowHeight,
        '--panel-inset': '0px',
        // The map keeps its controls clear of the panel bar, the add button and the card; the embed has none of them.
        '& .mapboxgl-ctrl-bottom-left, & .mapboxgl-ctrl-bottom-right': {
          bottom: '0 !important',
          marginBottom: '0 !important',
          marginRight: '0 !important',
        },
      }}
    >
      <Box component="main" sx={{ height: '100%', position: 'relative' }}>
        {props.children}
      </Box>
      <Button
        href={`https://${domain}${pathname}${search}`}
        target="_blank"
        rel="noopener"
        variant="contained"
        size="small"
        endIcon={<OpenInNewIcon fontSize="small" />}
        startIcon={<img src="/images/slackmapPinOnBlue.svg" alt="" style={{ height: 18 }} />}
        sx={{
          position: 'absolute',
          bottom: 28,
          left: 12,
          zIndex: 5,
          boxShadow: shadow.float,
          textTransform: 'none',
          whiteSpace: 'nowrap',
        }}
      >
        {text.slackmap}
      </Button>
    </Box>
  );
};
