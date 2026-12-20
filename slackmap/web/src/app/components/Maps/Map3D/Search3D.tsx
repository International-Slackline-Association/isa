import { useEffect, useRef } from 'react';

import MapboxGeocoder from '@mapbox/mapbox-gl-geocoder';
import '@mapbox/mapbox-gl-geocoder/dist/mapbox-gl-geocoder.css';
import { Box } from '@mui/material';

import { locale, messages } from 'i18n';

import { MAPBOX_TOKEN } from '../constants';

const text = messages({
  searchLocation: {
    en: 'Search location...',
    es: 'Buscar ubicación...',
    fr: 'Rechercher un lieu...',
    pt: 'Buscar local...',
  },
});

const C = 40075016.686;

// The place's box filling the view, as a 2D zoom; a point is shown at street level.
const zoomFor = (result: { bbox?: number[]; center: number[] }, viewport: { width: number; height: number }) => {
  if (!result.bbox) return 15;
  const [w, s, e, n] = result.bbox;
  const lat = (s + n) / 2;
  const k = Math.cos((lat * Math.PI) / 180);
  const merc = (l: number) => (1 - Math.asinh(Math.tan((l * Math.PI) / 180)) / Math.PI) / 2;
  const widthM = ((e - w) / 360) * C * k;
  const heightM = (merc(s) - merc(n)) * C * k;
  const mpp = Math.max(widthM / viewport.width, heightM / viewport.height, 0.5);
  return Math.min(17, Math.log2((C * k) / (512 * mpp)));
};

// The same search as the 2D map's, without a Mapbox map behind it.
export const Search3D = (props: { onResult: (place: { longitude: number; latitude: number; zoom: number }) => void }) => {
  const ref = useRef<HTMLDivElement>(null);
  const onResult = useRef(props.onResult);
  onResult.current = props.onResult;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const geocoder = new MapboxGeocoder({ accessToken: MAPBOX_TOKEN, placeholder: text.searchLocation, language: locale, marker: false, minLength: 3, flyTo: false });
    geocoder.addTo(el);
    geocoder.on('result', ({ result }: { result: { bbox?: number[]; center: number[] } }) => {
      const parent = el.parentElement;
      const zoom = zoomFor(result, { width: parent?.clientWidth ?? 800, height: parent?.clientHeight ?? 600 });
      onResult.current({ longitude: result.center[0], latitude: result.center[1], zoom });
    });
    return () => {
      geocoder.onRemove();
      el.replaceChildren();
    };
  }, []);

  return (
    <Box
      ref={ref}
      sx={{
        position: 'absolute',
        zIndex: 4,
        top: 12,
        left: 'calc(var(--panel-inset, 0px) + 12px)',
        width: { xs: 'calc(100vw - 24px)', lg: '300px' },
        '& .mapboxgl-ctrl-geocoder': { width: '100%', maxWidth: 'none' },
        '& .mapboxgl-ctrl-geocoder--icon-search': { height: '16px', top: '11px' },
      }}
    />
  );
};
