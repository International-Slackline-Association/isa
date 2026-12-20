import * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Map as ReactMapGL, ViewState } from 'react-map-gl/mapbox';
import type { MapRef } from 'react-map-gl/mapbox';

import { Feature } from 'geojson';

import { MapImage } from '../../Components/MapImage';
import { MapLoadingPlaceholder } from '../../Components/MapLoadingPlaceholder';
import { MAPBOX_TOKEN, defaultMapSettings, defaultMapViewState } from '../../constants';
import { useMapStyle } from '../../hooks/useMapStyle';
import type { View2D } from '../../Map3D/mode';
import { useView2dSync } from '../../hooks/useView2dSync';
import { fitMapToGeoJson } from '../../mapUtils';
import { SlacklineMapSources } from '../../sources/slacklineMapSources';
import { GeocoderControl } from '../geocoderControl';
import { useMapOptions } from '../useMapOptions';

interface Props {
  initialViewState?: Partial<ViewState>;
  // Framed once, when it first arrives.
  fitTo?: Feature[];
  // The feature being edited, left out of the map's own data.
  hiddenId?: string;
  sources?: React.ReactNode;
  showGeocoder?: boolean;
  onView?: (view: View2D) => void;
  jumpTo?: View2D;
  children?: React.ReactNode;
}

export const DrawableMap = (props: Props) => {
  const mapRef = useRef<MapRef>(null);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(props.initialViewState?.zoom);
  const fitted = useRef(false);

  const { selectedMapStyle } = useMapOptions();

  const { mapStyle, projection } = useMapStyle(zoomLevel, {
    style: selectedMapStyle,
  });

  useView2dSync(mapRef, isMapLoaded, props.onView, props.jumpTo);

  useEffect(() => {
    if (!isMapLoaded || fitted.current || !props.fitTo?.length || !mapRef.current) return;
    fitted.current = true;
    fitMapToGeoJson(mapRef, { type: 'FeatureCollection', features: props.fitTo }, { animation: { skip: true } });
  }, [isMapLoaded, props.fitTo]);

  const onMapLoad = () => {
    setIsMapLoaded(true);
    mapRef.current?.setPadding({ top: 0, left: 0, bottom: 0, right: 0 });
  };

  return (
    <>
      {!isMapLoaded && <MapLoadingPlaceholder />}
      <ReactMapGL
        {...defaultMapSettings}
        initialViewState={props.initialViewState || defaultMapViewState}
        mapStyle={mapStyle}
        onLoad={onMapLoad}
        onZoom={(e) => {
          setZoomLevel(e.viewState.zoom);
        }}
        ref={mapRef}
        projection={projection as any}
      >
        <MapImage name={'slackmap-line-marker'} url={'/images/line-marker.png'} sdf />
        <MapImage name={'slackmap-country-symbol'} url={'/images/country-symbol.png'} />

        {props.sources ?? <SlacklineMapSources displayFeature={'all'} filter={{ id: props.hiddenId }} />}
        {isMapLoaded && props.children}
        {props.showGeocoder && (
          <GeocoderControl
            mapboxAccessToken={MAPBOX_TOKEN}
            position="top-left"
            placeholder="Search location..."
            marker={false}
            minLength={3}
          />
        )}
      </ReactMapGL>
    </>
  );
};
