import { Box, Link } from '@mui/material';
import { messages } from 'i18n';
import { safeArea } from 'styles/theme/ui';

const text = messages({
  isa: { en: '© ISA ·', es: '© ISA ·', fr: '© ISA ·', pt: '© ISA ·' },
  mapbox: { en: '© Mapbox', es: '© Mapbox', fr: '© Mapbox', pt: '© Mapbox' },
  openStreetMap: { en: '© OpenStreetMap', es: '© OpenStreetMap', fr: '© OpenStreetMap', pt: '© OpenStreetMap' },
  improve: {
    en: 'Improve this map',
    es: 'Mejora este mapa',
    fr: 'Améliorer cette carte',
    pt: 'Melhore este mapa',
  },
  terms: { en: 'Terms', es: 'Términos', fr: 'Conditions', pt: 'Termos' },
  maxar: { en: '· © Maxar', es: '· © Maxar', fr: '· © Maxar', pt: '· © Maxar' },
});

export const MapTermsNote = (props: { satellite?: boolean }) => (
  <Box
    sx={{
      position: 'absolute',
      zIndex: 1,
      bottom: { xs: `calc(60px + ${safeArea.bottom})`, lg: 6 },
      left: 'calc(var(--panel-inset, 0px) + 6px)',
      paddingX: 0.75,
      borderRadius: 999,
      fontSize: 11,
      color: 'text.primary',
      backgroundColor: 'rgba(255,255,255,0.75)',
    }}
  >
    {text.isa}{' '}
    <Link href="https://www.mapbox.com/about/maps" target="_blank" color="inherit">
      {text.mapbox}
    </Link>{' '}
    ·{' '}
    <Link href="https://www.openstreetmap.org/copyright" target="_blank" color="inherit">
      {text.openStreetMap}
    </Link>{' '}
    {props.satellite && <>{text.maxar} </>}
    ·{' '}
    <Link href="https://www.mapbox.com/map-feedback" target="_blank" color="inherit">
      {text.improve}
    </Link>{' '}
    ·{' '}
    <Link href="/terms" color="inherit">
      {text.terms}
    </Link>
  </Box>
);
