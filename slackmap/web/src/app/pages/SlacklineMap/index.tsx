import { useCallback, useEffect, useState } from 'react';
import { MapGeoJSONFeature, ViewStateChangeEvent } from 'react-map-gl/mapbox';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router';

import { Box, Slide, Stack } from '@mui/material';

import { isEmbed, openOnSlackMap } from 'app/embed';
import { getSlacklinePointFeaturesOfCountry } from 'app/api/geojson-data';
import { GetGuideDetailsAPIResponse } from 'app/api/guide-api';
import { GetLineDetailsAPIResponse } from 'app/api/line-api';
import { GetSpotDetailsAPIResponse } from 'app/api/spot-api';
import { AddMenu } from 'app/components/AddMenu';
import { SlacklineMap } from 'app/components/Maps/SlacklineMap';
import { useMapOptions } from 'app/components/Maps/SlacklineMap/useMapOptions';
import { Map3DLayer, useMap3dMode } from 'app/components/Maps/Map3D/Map3DLayer';
import { Camera3D, view2dFrom3d } from 'app/components/Maps/Map3D/mode';
import { ModeToggle } from 'app/components/Maps/Map3D/ModeToggle';
import { mapUrlSearchParams, parseMapFeature } from 'app/components/Maps/mapUtils';
import { WelcomeTutorial } from 'app/components/Tutorials/WelcomeTutorial';
import { appActions } from 'app/slices/app';
import { selectHighlightedFeature, selectLastMapLocation } from 'app/slices/app/selectors';
import { FeatureCollection } from 'geojson';
import { useMediaQuery } from 'utils/hooks/useMediaQuery';

import { ActivityDetailCard } from './ActivityDetailCard';
import { CountryDetailCard } from './CountryDetailCard';
import { GuideDetailCard } from './GuideDetailCard';
import { LineDetailCard } from './LineDetailCard';
import { SpotDetailCard } from './SpotDetailCard';
import { useActiveSlacklineFeature } from './useActiveFeature';
import { radius, safeArea, shadow } from 'styles/theme/ui';

const featureGeoJsonDict: { [key: string]: FeatureCollection } = {};

const isFeatureTypeMainFeature = (type: string | undefined) => {
  return ['line', 'spot', 'guide'].includes(type ?? '');
};

export function SlacklineMapPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeFeatureGeoJson, setActiveFeatureGeoJson] = useState<FeatureCollection>();
  const [highlightedFeature, setHighlightedFeature] = useState<{
    id: string;
    type: SlacklineMapFeatureType;
  }>();

  const { activeFeature } = useActiveSlacklineFeature();
  const cardShown = Boolean(activeFeature) && !isEmbed;

  const [lastActiveFeature, setLastActiveFeature] = useState(activeFeature);

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const lastMapLocation = useSelector(selectLastMapLocation);
  const panelHighlightedFeature = useSelector(selectHighlightedFeature);

  const { isDesktop } = useMediaQuery();
  const options = useMapOptions();
  const mode = useMap3dMode();
  const camera3d = mode.camera;

  const updateActiveFeatureGeoJson = useCallback(async () => {
    if (!activeFeature) {
      setActiveFeatureGeoJson(undefined);
      return;
    }
    const { id, type } = activeFeature;
    if (isFeatureTypeMainFeature(type)) {
      const featureGeoJson = featureGeoJsonDict[id];
      if (featureGeoJson) {
        setActiveFeatureGeoJson(featureGeoJson);
      }
    } else if (type === 'country') {
      const { geoJson } = await getSlacklinePointFeaturesOfCountry(id);
      setActiveFeatureGeoJson(geoJson);
    } else if (type === 'activity') {
      setActiveFeatureGeoJson({
        type: 'FeatureCollection',
        features: [],
      });
    }
    if (!isDesktop) {
      window.scrollTo({
        top: window.innerHeight * 0.2,
        behavior: 'smooth',
      });
    }
  }, [activeFeature]);

  const navigateToFeature = useCallback(
    (id: string, type?: SlacklineMapFeatureType) => {
      if (!type) return;
      const open = isEmbed ? openOnSlackMap : navigate;

      const search = camera3d ? `?${searchParams.toString()}` : '';
      if (type === 'group') {
        open(`/communities/group/${id}`);
      } else if (isFeatureTypeMainFeature(type)) {
        open(`/${type}/${id}${search}`);
      } else if (type === 'country') {
        open(`/country/${id}${search}`);
      }
    },
    [navigate, camera3d, searchParams],
  );

  useEffect(() => {
    updateActiveFeatureGeoJson();
    if (activeFeature) {
      setLastActiveFeature(activeFeature);
    }
  }, [activeFeature]);

  const onSelectedFeatureChange = useCallback(
    (feature?: MapGeoJSONFeature) => {
      if (!feature) return;

      const { id, type } = parseMapFeature<SlacklineMapFeatureType>(feature);
      navigateToFeature(id, type);
    },
    [activeFeature],
  );

  const onFeatureDetailsLoaded = useCallback(
    (
      featureDetailsResponse:
        | GetLineDetailsAPIResponse
        | GetSpotDetailsAPIResponse
        | GetGuideDetailsAPIResponse,
    ) => {
      if (!featureDetailsResponse) return;
      featureGeoJsonDict[featureDetailsResponse.id] =
        featureDetailsResponse.geoJson as FeatureCollection;

      if (activeFeature?.id === featureDetailsResponse.id) {
        updateActiveFeatureGeoJson();
      }
    },
    [activeFeature, isDesktop],
  );

  const highlightFeature = useCallback(
    (featureId?: string, featureType?: SlacklineMapFeatureType) => {
      if (!featureId || !featureType) {
        setHighlightedFeature(undefined);
        return;
      }
      setHighlightedFeature({ id: featureId, type: featureType });
    },
    [setHighlightedFeature],
  );

  const onMapMoveEnd = useCallback(
    (event: ViewStateChangeEvent) => {
      const { longitude, latitude, zoom, bearing } = event.viewState;
      // Underneath 3D the 2D map only follows; 3D keeps the place.
      if (camera3d) return;
      dispatch(appActions.updateLastMapLocation({ longitude, latitude, zoom, bearing }));
      if (!activeFeature && !isEmbed) {
        const next = new URLSearchParams(window.location.search);
        next.set('map', mapUrlSearchParams.stringify(longitude, latitude, zoom));
        setSearchParams(next, { replace: true });
      }
    },
    [activeFeature, dispatch, camera3d, setSearchParams],
  );

  const onCamera3dIdle = useCallback(
    (camera: Camera3D) => {
      const { longitude, latitude, zoom } = view2dFrom3d(camera, window.innerHeight);
      dispatch(appActions.updateLastMapLocation({ longitude, latitude, zoom }));
      mode.onIdle(camera);
    },
    [dispatch, mode.onIdle],
  );

  const exit3d = useCallback(
    (view: { longitude: number; latitude: number; zoom: number; bearing?: number }) => {
      const { longitude, latitude, zoom } = view;
      dispatch(appActions.updateLastMapLocation({ longitude, latitude, zoom }));
      mode.exit(view);
    },
    [dispatch, mode.exit],
  );

  return (
    <Stack
      direction={{ xs: 'column', lg: 'row' }}
      sx={{
        minHeight: '100%',
        position: 'relative',
        height: '100%',
        overflowX: 'hidden',
        // How much of the map's right edge the open card covers, for the controls to stay clear of it.
        '--card-inset': isDesktop && !isEmbed && (activeFeature || lastActiveFeature) ? 'max(30vw, 352px)' : '0px',
        // On phones the open card is a sheet over the lower 60%; the map's controls sit above it.
        '& .mapboxgl-ctrl-bottom-right': !isDesktop && cardShown ? { bottom: '60%', mb: '0 !important' } : {},
      }}
    >
      {!activeFeature && !isEmbed && <WelcomeTutorial />}
      <Box
        sx={{
          height: '100%',
          width: { xs: '100%', lg: '100%' },
          position: 'relative',
          flexShrink: 0,
        }}
      >
        {!isEmbed && <AddMenu />}
        {options.FilterChips}
        {options.MapStyleMenu}
        {/* Under 3D the 2D map's own controls would show through. */}
        <Box sx={{ position: 'absolute', inset: 0, '& .mapboxgl-control-container': { visibility: camera3d ? 'hidden' : undefined } }}>
        <SlacklineMap
          options={options}
          onView={mode.on2dView}
          jumpTo={mode.jumpTo}
          onSelectedFeatureChange={onSelectedFeatureChange}
          onMapMoveEnd={onMapMoveEnd}
          initialViewState={
            camera3d ? view2dFrom3d(camera3d, window.innerHeight) : mapUrlSearchParams.parse(searchParams) || lastMapLocation
          }
          activeSlacklineFeature={activeFeature}
          activeSlacklineFeatureGeoJson={activeFeatureGeoJson}
          highlightedSlacklineFeature={highlightedFeature ?? panelHighlightedFeature}
        />
        </Box>
        <Map3DLayer
          camera={camera3d}
          phone={!isDesktop}
          leave={mode.leave}
          search
          onCameraIdle={onCamera3dIdle}
          onExit={exit3d}
          filter={{
            display: options.selectedDisplayFeature,
            lineType: options.selectedLineType,
            spotType: options.selectedSpotType,
          }}
          selected={activeFeature}
          onSelect={(f) => navigateToFeature(f.id, f.type)}
          padding={
            cardShown
              ? isDesktop
                ? { right: Math.max(window.innerWidth * 0.3, 352) + 12, bottom: 0 }
                : { right: 0, bottom: window.innerHeight * 0.6 }
              : undefined
          }
          controlsBottom={
            !isDesktop && cardShown ? 'calc(60% + 12px)' : isEmbed ? 34 : { xs: `calc(140px + ${safeArea.bottom})`, lg: 34 }
          }
        />
        {mode.available && (
          <ModeToggle
            is3d={mode.is3d}
            canEnter={mode.canEnter}
            onChange={mode.setMode}
            sx={{
              left: 'calc(var(--panel-inset, 0px) + (100% - var(--panel-inset, 0px) - var(--card-inset, 0px)) / 2)',
              bottom: !isDesktop && cardShown ? 'calc(60% + 12px)' : isEmbed ? 24 : { xs: `calc(76px + ${safeArea.bottom})`, lg: 24 },
            }}
          />
        )}
      </Box>

      {!isEmbed && <Slide
        in={Boolean(activeFeature)}
        direction={isDesktop ? 'left' : 'up'}
        onExited={() => setLastActiveFeature(undefined)}
      >
        <Box
          sx={{
            flex: 1,
            position: 'absolute',
            top: isDesktop ? 12 : '40%',
            bottom: isDesktop ? 12 : 0,
            right: isDesktop ? 12 : 0,
            width: isDesktop ? 'calc(max(30vw, 352px) - 12px)' : '100%',
            borderRadius: isDesktop ? `${radius.card}px` : '18px 18px 0 0',
            boxShadow: shadow.float,
            overflow: 'hidden',
            zIndex: 4,
            pb: isDesktop ? 0 : safeArea.bottom,
            bgcolor: 'background.paper',
          }}
        >
          {lastActiveFeature?.type === 'line' && (
            <LineDetailCard
              lineId={lastActiveFeature.id}
              onDetailsLoaded={onFeatureDetailsLoaded}
            />
          )}
          {lastActiveFeature?.type === 'spot' && (
            <SpotDetailCard
              spotId={lastActiveFeature.id}
              onDetailsLoaded={onFeatureDetailsLoaded}
            />
          )}
          {lastActiveFeature?.type === 'guide' && (
            <GuideDetailCard
              guideId={lastActiveFeature.id}
              onDetailsLoaded={onFeatureDetailsLoaded}
            />
          )}
          {lastActiveFeature?.type === 'country' && (
            <CountryDetailCard
              countryCode={lastActiveFeature.id}
              onChangelogHover={highlightFeature}
              onChangelogClick={navigateToFeature}
            />
          )}
          {lastActiveFeature?.type === 'activity' && (
            <ActivityDetailCard
              onChangelogHover={highlightFeature}
              onChangelogClick={navigateToFeature}
            />
          )}
        </Box>
      </Slide>}
    </Stack>
  );
}
