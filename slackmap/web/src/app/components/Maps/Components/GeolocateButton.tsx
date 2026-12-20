import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { GeolocateControl, useMap } from 'react-map-gl/mapbox';

import { messages } from 'i18n';
import { showWarningNotification } from 'utils';

const text = messages({
  denied: {
    en: "Location is off for SlackMap. Allow it in your browser or phone's settings.",
    es: 'La ubicación está desactivada para SlackMap. Permítela en los ajustes de tu navegador o teléfono.',
    fr: 'La localisation est désactivée pour SlackMap. Autorisez-la dans les réglages de votre navigateur ou téléphone.',
    pt: 'A localização está desativada para o SlackMap. Permita nas configurações do navegador ou do celular.',
  },
  notFound: {
    en: 'Your location could not be found.',
    es: 'No se pudo encontrar tu ubicación.',
    fr: 'Votre position est introuvable.',
    pt: 'Não foi possível encontrar sua localização.',
  },
});

// Mapbox gives no sign when the browser refuses the location: it errors silently, or disables its
// button once the refusal is remembered. A disabled button takes no tap, so the tap is read through it.
export const GeolocateButton = () => {
  const dispatch = useDispatch();
  const { current: map } = useMap();

  useEffect(() => {
    const container = map?.getContainer();
    if (!container) return;
    const onClick = (event: MouseEvent) => {
      const group = event.target instanceof Element ? event.target : null;
      if (group?.querySelector(':scope > .mapboxgl-ctrl-geolocate:disabled')) {
        dispatch(showWarningNotification(text.denied));
      }
    };
    container.addEventListener('click', onClick);
    return () => container.removeEventListener('click', onClick);
  }, [map, dispatch]);

  return (
    <GeolocateControl
      position="bottom-right"
      onError={(error) =>
        dispatch(
          showWarningNotification(
            error.code === error.PERMISSION_DENIED ? text.denied : text.notFound,
          ),
        )
      }
    />
  );
};
