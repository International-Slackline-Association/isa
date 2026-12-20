import { RefObject, useEffect, useRef } from 'react';
import type { MapRef } from 'react-map-gl/mapbox';

import type { View2D } from '../Map3D/mode';

// Keeps the 2D map and the 3D mode in step: where the 2D map is, for opening 3D there, and the place 3D left
// off, for the 2D map underneath to be there when it shows again.
export const useView2dSync = (mapRef: RefObject<MapRef | null>, isMapLoaded: boolean, onView?: (view: View2D) => void, jumpTo?: View2D) => {
  const latest = useRef(onView);
  latest.current = onView;

  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!isMapLoaded || !map) return;
    const report = () => {
      const c = map.getCenter();
      latest.current?.({ longitude: c.lng, latitude: c.lat, zoom: map.getZoom(), bearing: map.getBearing() });
    };
    report();
    map.on('moveend', report);
    return () => {
      map.off('moveend', report);
    };
  }, [isMapLoaded]);

  useEffect(() => {
    if (!isMapLoaded || !jumpTo) return;
    mapRef.current?.jumpTo({ center: [jumpTo.longitude, jumpTo.latitude], zoom: jumpTo.zoom, bearing: jumpTo.bearing ?? 0, pitch: 0 });
  }, [isMapLoaded, jumpTo]);
};
