import { Box, Link } from '@mui/material';

import { messages } from 'i18n';
import { safeArea } from 'styles/theme/ui';

import type { ImagerySourceId } from './engine/imagery';

const text = messages({
  mapboxLogo: { en: 'Mapbox logo', es: 'Logo de Mapbox', fr: 'Logo Mapbox', pt: 'Logo do Mapbox' },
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
  terrain: {
    en: 'Terrain © Mapterhorn',
    es: 'Terreno © Mapterhorn',
    fr: 'Relief © Mapterhorn',
    pt: 'Terreno © Mapterhorn',
  },
  swisstopo: { en: '© swisstopo', es: '© swisstopo', fr: '© swisstopo', pt: '© swisstopo' },
  ign: { en: '© IGN', es: '© IGN', fr: '© IGN', pt: '© IGN' },
  maxar: { en: '· © Maxar ·', es: '· © Maxar ·', fr: '· © Maxar ·', pt: '· © Maxar ·' },
});

// Every source on screen is credited; Mapbox's wordmark shows whenever its photos do.
export const Attribution3D = (props: { sources: ImagerySourceId[] }) => {
  const mapbox = props.sources.includes('mapbox');
  return (
    <Box
      sx={{
        position: 'absolute',
        zIndex: 1,
        bottom: { xs: `calc(60px + ${safeArea.bottom})`, lg: 6 },
        left: 'calc(var(--panel-inset, 0px) + 6px)',
        right: 'calc(var(--card-inset, 0px) + 60px)',
        display: 'flex',
        alignItems: 'flex-end',
        gap: 0.75,
        flexWrap: 'wrap',
        pointerEvents: 'none',
        '& > *': { pointerEvents: 'auto' },
      }}
    >
      {mapbox && <Link className="mapboxgl-ctrl-logo" href="https://www.mapbox.com/" target="_blank" aria-label={text.mapboxLogo} sx={{ display: 'block', flexShrink: 0 }} />}
      <Box sx={{ px: 0.75, borderRadius: 999, fontSize: 11, color: 'text.primary', backgroundColor: 'rgba(255,255,255,0.75)' }}>
        {text.isa}{' '}
        <Link href="https://mapterhorn.com/attribution" target="_blank" color="inherit">
          {text.terrain}
        </Link>
        {props.sources.includes('swisstopo') && (
          <>
            {' '}·{' '}
            <Link href="https://www.swisstopo.admin.ch/" target="_blank" color="inherit">
              {text.swisstopo}
            </Link>
          </>
        )}
        {props.sources.includes('ign') && (
          <>
            {' '}·{' '}
            <Link href="https://geoservices.ign.fr" target="_blank" color="inherit">
              {text.ign}
            </Link>
          </>
        )}
        {mapbox && (
          <>
            {' '}·{' '}
            <Link href="https://www.mapbox.com/about/maps" target="_blank" color="inherit">
              {text.mapbox}
            </Link>{' '}
            ·{' '}
            <Link href="https://www.openstreetmap.org/copyright" target="_blank" color="inherit">
              {text.openStreetMap}
            </Link>{' '}
            {text.maxar}{' '}
            <Link href="https://www.mapbox.com/map-feedback" target="_blank" color="inherit">
              {text.improve}
            </Link>
          </>
        )}{' '}
        ·{' '}
        <Link href="/terms" color="inherit">
          {text.terms}
        </Link>
      </Box>
    </Box>
  );
};
