import { Fragment, useRef, useState } from 'react';
import {
  MapGeoJSONFeature,
  NavigationControl,
  Map as ReactMapGL,
  ViewState,
  ViewStateChangeEvent,
} from 'react-map-gl/mapbox';
import type { MapRef } from 'react-map-gl/mapbox';

import { Box } from '@mui/material';

import type { FeatureCollection } from 'geojson';
import 'mapbox-gl/dist/mapbox-gl.css';

import { GeolocateButton } from '../Components/GeolocateButton';
import { MapTermsNote } from '../Components/TermsNote';
import { MapImage } from '../Components/MapImage';
import { MapDataLoadingIndicator } from '../Components/MapDataLoadingIndicator';
import { MapLoadingPlaceholder } from '../Components/MapLoadingPlaceholder';
import { MAPBOX_TOKEN, defaultMapSettings, defaultMapViewState, mapStyles } from '../constants';
import type { View2D } from '../Map3D/mode';
import { useActiveFeature } from '../hooks/useActiveFeature';
import { useActiveFeatureGeoJson } from '../hooks/useActiveFeatureGeoJson';
import { useHighlightedFeature } from '../hooks/useHighlightedFeature';
import { useHoveredFeature } from '../hooks/useHoveredFeature';
import { useMapEvents } from '../hooks/useMapEvents';
import { useMapStyle } from '../hooks/useMapStyle';
import { useSelectedFeature } from '../hooks/useSelectedFeature';
import { useView2dSync } from '../hooks/useView2dSync';
import { useZoomToUserLocationOnMapLoad } from '../hooks/useZoomToUserLocation';
import { cursorInteractableLayerIds, isMouseHoverableLayer } from '../layers';
import { SlacklineMapSourceIds, SlacklineMapSources } from '../sources/slacklineMapSources';
import { MapFeatureEntity } from '../types';
import { GeocoderControl } from './geocoderControl';
import { useMapOptions } from './useMapOptions';
import { mapControlsSx } from 'styles/theme/panelTheme';
import { safeArea } from 'styles/theme/ui';
import { useMediaQuery } from 'utils/hooks/useMediaQuery';

interface Props {
  onMapMoveEnd?: (event: ViewStateChangeEvent) => void;
  initialViewState?: Partial<ViewState>;
  onSelectedFeatureChange?: (feature?: MapGeoJSONFeature) => void;
  activeSlacklineFeature?: MapFeatureEntity<SlacklineMapFeatureType>;
  highlightedSlacklineFeature?: MapFeatureEntity<SlacklineMapFeatureType>;
  activeSlacklineFeatureGeoJson?: FeatureCollection;
  // The page's filters, shared with the 3D map.
  options: ReturnType<typeof useMapOptions>;
  onView?: (view: View2D) => void;
  jumpTo?: View2D;
}

export const SlacklineMap = (props: Props) => {
  const mapRef = useRef<MapRef>(null);
  const [zoomLevel, setZoomLevel] = useState(props.initialViewState?.zoom);

  const { MapStyleControl, selectedDisplayFeature, selectedLineType, selectedSpotType, selectedMapStyle } = props.options;

  const { isDesktop } = useMediaQuery();
  const { mapStyle, projection } = useMapStyle(zoomLevel, {
    style: selectedMapStyle,
  });


  const { hoveredFeature, setHoveredMapboxFeature, setHoveredFeature } = useHoveredFeature(mapRef);
  const { selectedFeature, setSelectedFeature, setSelectedMapboxFeature } =
    useSelectedFeature(mapRef);
  const { isMapLoaded, onMapLoad, onMouseMove, onMapClick, cursor } = useMapEvents(mapRef, {
    onMouseMovedToFeature(feature) {
      if (isMouseHoverableLayer(feature.layer?.id)) {
        setHoveredMapboxFeature(feature);
      }
    },
    onMouseMovedToVoid() {
      setHoveredFeature(undefined);
    },
    onClickedToFeature(feature) {
      if (isMouseHoverableLayer(feature.layer?.id)) {
        setSelectedMapboxFeature(feature);
        props.onSelectedFeatureChange?.(feature);
      }
    },
  });
  useActiveFeature(
    mapRef,
    isMapLoaded,
    props.activeSlacklineFeature,
    selectedFeature,
    setSelectedFeature,
  );

  useHighlightedFeature(
    mapRef,
    isMapLoaded,
    props.highlightedSlacklineFeature,
    hoveredFeature,
    setHoveredFeature,
  );

  useZoomToUserLocationOnMapLoad(
    mapRef,
    isMapLoaded,
    Boolean(props.initialViewState) || Boolean(props.activeSlacklineFeature),
  );

  useView2dSync(mapRef, isMapLoaded, props.onView, props.jumpTo);

  useActiveFeatureGeoJson(mapRef, isMapLoaded, props.activeSlacklineFeatureGeoJson, {
    paddingType: {
      padExplicityly:
        props.activeSlacklineFeature?.type === 'activity' ||
        props.activeSlacklineFeature?.type === 'country',
      padOnFit: true,
    },
    minBufferRadiusInKm: props.activeSlacklineFeature?.type === 'activity' ? 300 : undefined,
  });

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: '100%',
        '& .mapboxgl-ctrl-top-left': {
          right: { xs: 0, lg: 'auto' },
          // Above the filter chips, so the search results open over them.
          zIndex: 4,
        },
        '& .mapboxgl-ctrl-geocoder': {
          marginTop: '12px',
          marginLeft: 'calc(var(--panel-inset, 0px) + 12px)',
          width: { xs: 'calc(100vw - 24px)', lg: '300px' },
          maxWidth: 'none',
        },
        '& .mapboxgl-ctrl-geocoder--icon-search': {
          height: '16px',
          top: '11px',
        },

        ...mapControlsSx,
        '& .mapboxgl-ctrl-logo': {
          display: 'none',
        },
        // On phones the panel's bar covers the bottom.
        '& .mapboxgl-ctrl-bottom-left': { marginBottom: { xs: `calc(56px + ${safeArea.bottom})`, lg: 0 }, marginLeft: 'var(--panel-inset, 0px)' },
        // and the add button sits above it.
        '& .mapboxgl-ctrl-bottom-right': { marginBottom: { xs: `calc(140px + ${safeArea.bottom})`, lg: 0 }, marginRight: 'var(--card-inset, 0px)' },
      }}
    >
      {!isMapLoaded && <MapLoadingPlaceholder pad={Boolean(props.activeSlacklineFeature)} />}
      <MapDataLoadingIndicator
        mapRef={mapRef}
        isMapLoaded={isMapLoaded}
        sourceId={SlacklineMapSourceIds.linePoints}
      />
      <MapTermsNote satellite={mapStyle === mapStyles.satelliteStreets} />
      <ReactMapGL
        {...defaultMapSettings}
        initialViewState={props.initialViewState || defaultMapViewState}
        mapStyle={mapStyle}
        interactiveLayerIds={cursorInteractableLayerIds}
        onLoad={onMapLoad}
        onClick={onMapClick}
        onMoveEnd={props.onMapMoveEnd}
        onMouseMove={onMouseMove}
        cursor={cursor}
        onZoom={(e) => {
          setZoomLevel(e.viewState.zoom);
        }}
        ref={mapRef}
        projection={projection}
      >
        <GeolocateButton />
        {/* The navigation control reads its options only when added; remounting the group keeps the stack's order. */}
        <Fragment key={`${isDesktop}`}>
          <NavigationControl
            position="bottom-right"
            // Phones pinch to zoom; without the buttons the stack fits above an open card.
            showZoom={isDesktop}
            showCompass={false}
          />
          {MapStyleControl}
        </Fragment>
        <GeocoderControl
          mapboxAccessToken={MAPBOX_TOKEN}
          position="top-left"
          placeholder="Search location..."
          marker={false}
          minLength={3}
        />
        <MapImage name={'slackmap-line-marker'} url={'/images/line-marker.png'} sdf />
        <MapImage name={'slackmap-country-symbol'} url={'/images/country-symbol.png'} />

        <SlacklineMapSources
          displayFeature={selectedDisplayFeature}
          filter={{
            country:
              props.activeSlacklineFeature?.type === 'country'
                ? props.activeSlacklineFeature?.id
                : undefined,
            lineType: selectedLineType,
            spotType: selectedSpotType,
          }}
        />
      </ReactMapGL>
    </Box>
  );
};
