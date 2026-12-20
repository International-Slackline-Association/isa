import { Box, Link } from '@mui/material';

import { safeArea } from 'styles/theme/ui';

import type { ImagerySourceId } from './engine/imagery';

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
      {mapbox && <Link className="mapboxgl-ctrl-logo" href="https://www.mapbox.com/" target="_blank" aria-label="Mapbox logo" sx={{ display: 'block', flexShrink: 0 }} />}
      <Box sx={{ px: 0.75, borderRadius: 999, fontSize: 11, color: 'text.primary', backgroundColor: 'rgba(255,255,255,0.75)' }}>
        © ISA ·{' '}
        <Link href="https://mapterhorn.com/attribution" target="_blank" color="inherit">
          Terrain © Mapterhorn
        </Link>
        {props.sources.includes('swisstopo') && (
          <>
            {' '}·{' '}
            <Link href="https://www.swisstopo.admin.ch/" target="_blank" color="inherit">
              © swisstopo
            </Link>
          </>
        )}
        {props.sources.includes('ign') && (
          <>
            {' '}·{' '}
            <Link href="https://geoservices.ign.fr" target="_blank" color="inherit">
              © IGN
            </Link>
          </>
        )}
        {mapbox && (
          <>
            {' '}·{' '}
            <Link href="https://www.mapbox.com/about/maps" target="_blank" color="inherit">
              © Mapbox
            </Link>{' '}
            ·{' '}
            <Link href="https://www.openstreetmap.org/copyright" target="_blank" color="inherit">
              © OpenStreetMap
            </Link>{' '}
            · © Maxar ·{' '}
            <Link href="https://www.mapbox.com/map-feedback" target="_blank" color="inherit">
              Improve this map
            </Link>
          </>
        )}{' '}
        ·{' '}
        <Link href="/terms" color="inherit">
          Terms
        </Link>
      </Box>
    </Box>
  );
};
