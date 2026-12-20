import { CircularProgress, Typography, styled, Stack } from '@mui/material';

import { Text, messages } from 'i18n';

const text = messages({
  loading: { en: 'Loading', es: 'Cargando', fr: 'Chargement', pt: 'Carregando' },
});

interface Props {
  loadingText?: Text;
}
export const LoadingIndicator = styled((props: Props) => {
  return (
    <Stack
      spacing={1}
      sx={{
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        width: '100%',
        flex: 1,
        // ...props.sx,
      }}
    >
      <CircularProgress />
      <Typography variant="subtitle1" color="primary">
        {props.loadingText || text.loading}
      </Typography>
    </Stack>
  );
})();
