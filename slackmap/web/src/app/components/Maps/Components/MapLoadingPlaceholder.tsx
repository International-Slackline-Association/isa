import { Box, Typography, darken } from '@mui/material';

import { isEmbed } from 'app/embed';
import { messages } from 'i18n';
import { appColors } from 'styles/theme/colors';

import { MAP_PADDING_RIGHT_FOR_FEATURE_CARD } from '../constants';

const text = messages({
  loading: { en: 'Loading Map...', es: 'Cargando mapa...', fr: 'Chargement de la carte...', pt: 'Carregando mapa...' },
});

export const MapLoadingPlaceholder = (props: { pad?: boolean }) => {
  const rightPadding = props.pad && !isEmbed ? `${MAP_PADDING_RIGHT_FOR_FEATURE_CARD}px` : undefined;
  return (
    <Box
      sx={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: 2,
        backgroundColor: darken(appColors.slackmapBlue, 0.9),
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'column',
        padding: 10,
        paddingRight: rightPadding,
      }}
    >
      <img
        style={{ maxWidth: '100%', maxHeight: '100%' }}
        src={'/images/slackmapLogo.png'}
        alt=""
      />
      <Typography variant="h6" sx={{ color: (t) => t.palette.primary.contrastText }}>
        {text.loading}
      </Typography>
    </Box>
  );
};
