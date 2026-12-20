import { MutableRefObject, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';

import CloseIcon from '@mui/icons-material/Close';
import { Box, Button, IconButton, Typography } from '@mui/material';

import 'mapbox-gl/dist/mapbox-gl.css';

import { terrainBaseUrl } from 'app/api/constants';
import { messages } from 'i18n';
import { appColors } from 'styles/theme/colors';
import { mapControlsSx } from 'styles/theme/panelTheme';
import { shadow, ui } from 'styles/theme/ui';
import { showWarningNotification } from 'utils';
import { useAppLocalStorage } from 'utils/hooks/useAppLocalStorage';

import type { DrawHandlers, DrawSurface } from '../Draw/draft';
import { Attribution3D } from './Attribution3D';
import { Controls3D, ViewOptions } from './Controls3D';
import { Engine, EngineStatus } from './engine/Engine';
import type { FeatureFilter, PickedFeature } from './engine/features';
import type { Quality } from './engine/tiles';
import { Camera3D, isTooFarFor3d, MIN_3D_ZOOM, TOP_DOWN_PITCH, View2D, view2dFrom3d, zoomToDistance } from './mode';
import { Search3D } from './Search3D';
import { useFeatureData } from './useFeatureData';


export type Map3DProps = {
  camera: Camera3D;
  phone: boolean;
  // Asked to go back to 2D: the camera tilts down first, then `onExit`.
  leave?: boolean;
  // Fading out after `onExit`.
  leaving?: boolean;
  onCameraIdle?: (camera: Camera3D) => void;
  onExit: (view: View2D) => void;
  filter?: FeatureFilter;
  selected?: { id: string; type: string };
  onSelect?: (feature: PickedFeature) => void;
  // How much of the map the open card covers, so the camera centres on the rest.
  padding?: { right: number; bottom: number };
  // The feature being edited: the drawing shows it instead.
  hiddenId?: string;
  search?: boolean;
  controlsBottom: string | number | object;
  // Drawing on the page: 3D is the surface the drawing tool draws on, and passes it the input.
  drawing?: { focus: boolean; handlers: MutableRefObject<DrawHandlers | undefined>; onSurface: (surface?: DrawSurface) => void };
};

const TILT_PITCH = 55;
const FADE_MS = 350;
const READY_TIMEOUT_MS = 4000;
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
  loading3d: { en: 'Loading 3D…', es: 'Cargando 3D…', fr: 'Chargement 3D…', pt: 'Carregando 3D…' },
  loadingTerrain: {
    en: 'Loading terrain…',
    es: 'Cargando terreno…',
    fr: 'Chargement du relief…',
    pt: 'Carregando terreno…',
  },
  coarse: {
    en: (m: number) => `◐ coarse terrain here (${m} m)`,
    es: (m: number) => `◐ terreno poco detallado aquí (${m} m)`,
    fr: (m: number) => `◐ relief peu précis ici (${m} m)`,
    pt: (m: number) => `◐ terreno pouco detalhado aqui (${m} m)`,
  },
  slow: { en: '3D is running slowly.', es: 'El 3D va lento.', fr: 'La 3D est lente.', pt: 'O 3D está lento.' },
  switchToLight: {
    en: 'Switch to Light',
    es: 'Cambiar a Ligero',
    fr: 'Passer en Léger',
    pt: 'Mudar para Leve',
  },
  dismiss: { en: 'Dismiss', es: 'Cerrar', fr: 'Fermer', pt: 'Fechar' },
  paused: {
    en: '3D paused: the browser stopped its graphics.',
    es: '3D en pausa: el navegador detuvo sus gráficos.',
    fr: '3D en pause : le navigateur a arrêté ses graphismes.',
    pt: '3D pausado: o navegador parou os gráficos.',
  },
  terrainFailed: {
    en: "Terrain couldn't load",
    es: 'No se pudo cargar el terreno',
    fr: 'Le relief n’a pas pu être chargé',
    pt: 'Não foi possível carregar o terreno',
  },
  serverDown: {
    en: "The terrain server can't be reached right now.",
    es: 'No se puede acceder al servidor del terreno ahora mismo.',
    fr: 'Le serveur de relief est injoignable pour le moment.',
    pt: 'O servidor de terreno não está acessível agora.',
  },
  backTo2d: { en: 'Back to 2D', es: 'Volver a 2D', fr: 'Revenir en 2D', pt: 'Voltar ao 2D' },
});

const Chip = (props: { children: ReactNode; sx?: object }) => (
  <Box
    sx={{
      position: 'absolute',
      zIndex: 2,
      px: 1.25,
      py: 0.5,
      borderRadius: 999,
      bgcolor: '#fff',
      color: ui.text,
      fontSize: 13,
      fontWeight: 600,
      boxShadow: shadow.chip,
      display: 'flex',
      alignItems: 'center',
      gap: 1,
      ...props.sx,
    }}
  >
    {props.children}
  </Box>
);

export default function Map3D(props: Map3DProps) {
  const dispatch = useDispatch();
  const container = useRef<HTMLDivElement>(null);
  const [engine, setEngine] = useState<Engine>();
  const quality = useAppLocalStorage('map3d.quality', 'hd');
  const contours = useAppLocalStorage('map3d.contours', false);
  const photos = useAppLocalStorage('map3d.photos', true);
  const lightHintSeen = useAppLocalStorage('map3d.lightHintSeen', false);
  const [status, setStatus] = useState<EngineStatus>({ loading: true, sources: [], shown: false, failed: false });
  const [heading, setHeading] = useState(props.camera.heading);
  const [slow, setSlow] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [ready, setReady] = useState(false);
  const lastCamera = useRef(props.camera);
  const tiltIn = useRef(props.camera.pitch >= TOP_DOWN_PITCH - 1);
  const leavingTo2d = useRef(false);
  const latest = useRef(props);
  latest.current = props;
  const data = useFeatureData();

  const height = () => container.current?.clientHeight ?? window.innerHeight;

  const leaveTo2d = useCallback(
    async (e = engine) => {
      if (leavingTo2d.current) return;
      leavingTo2d.current = true;
      if (e && !status.failed) await e.tiltTo(TOP_DOWN_PITCH, 0, 550);
      latest.current.onExit(view2dFrom3d(e?.getCamera() ?? lastCamera.current, height()));
    },
    [engine, status.failed],
  );

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const e = new Engine(
      el,
      { quality: quality.value as Quality, contours: contours.value, phone: props.phone, camera: lastCamera.current, terrainBaseUrl },
      {
        onCameraIdle: (c) => {
          lastCamera.current = c;
          setHeading(c.heading);
          if (leavingTo2d.current) return;
          if (isTooFarFor3d(c, height())) leaveTo2dRef.current(e);
          else latest.current.onCameraIdle?.(c);
        },
        onPick: (f) => f && latest.current.onSelect?.(f),
        onStatus: setStatus,
        onSlow: () => setSlow(true),
        onDraftPlace: (p) => latest.current.drawing?.handlers.current?.place(p),
        onDraftVertex: (f, v) => latest.current.drawing?.handlers.current?.vertex(f, v),
        onDraftChange: (features, final, select) => latest.current.drawing?.handlers.current?.change(features, final, select),
        onDraftPreview: (p) => latest.current.drawing?.handlers.current?.preview(p),
      },
    );
    const lost = (event: Event) => {
      event.preventDefault();
      setContextLost(true);
    };
    const restored = () => setContextLost(false);
    const canvas = el.querySelector('canvas');
    canvas?.addEventListener('webglcontextlost', lost);
    canvas?.addEventListener('webglcontextrestored', restored);
    setEngine(e);
    return () => {
      canvas?.removeEventListener('webglcontextlost', lost);
      canvas?.removeEventListener('webglcontextrestored', restored);
      lastCamera.current = e.getCamera();
      e.dispose();
      setEngine(undefined);
    };
  }, [quality.value]);

  useEffect(() => {
    if (!engine) return;
    const drawing = latest.current.drawing;
    drawing?.onSurface(engine);
    return () => drawing?.onSurface(undefined);
  }, [engine]);

  const leaveTo2dRef = useRef(leaveTo2d);
  leaveTo2dRef.current = leaveTo2d;

  useEffect(() => {
    if (props.leave) leaveTo2d();
  }, [props.leave]);

  // Switched back to 3D while still fading out.
  useEffect(() => {
    if (!props.leaving) leavingTo2d.current = false;
  }, [props.leaving]);

  useEffect(() => {
    if (ready) return;
    if (status.shown || status.failed) {
      setReady(true);
      return;
    }
    const timer = setTimeout(() => setReady(true), READY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [status.shown, status.failed, ready]);

  useEffect(() => {
    if (!ready || !engine || !tiltIn.current) return;
    tiltIn.current = false;
    const timer = setTimeout(() => engine.tiltTo(TILT_PITCH, undefined, 1100), FADE_MS / 2);
    return () => clearTimeout(timer);
  }, [ready, engine]);

  const shownData = useMemo(() => {
    const id = props.hiddenId;
    if (!data || !id) return data;
    return {
      lines: data.lines.filter((l) => l.id !== id),
      spots: data.spots.filter((s) => s.id !== id),
      guides: data.guides.filter((g) => g.id !== id),
    };
  }, [data, props.hiddenId]);
  useEffect(() => {
    if (engine && shownData) engine.setFeatures(shownData);
  }, [engine, shownData]);

  useEffect(() => {
    engine?.setFilter(props.filter ?? { display: 'all' });
  }, [engine, JSON.stringify(props.filter)]);

  useEffect(() => {
    engine?.setContours(contours.value);
  }, [engine, contours.value]);

  useEffect(() => {
    engine?.setPhotos(photos.value);
  }, [engine, photos.value]);

  useEffect(() => {
    engine?.setPadding(props.padding ?? { right: 0, bottom: 0 });
  }, [engine, props.padding?.right, props.padding?.bottom]);

  // A feature picked after the map opened is flown to; the one it opened with keeps the camera of the link.
  const flownTo = useRef(props.selected?.id);
  useEffect(() => {
    engine?.setSelected(props.selected?.id);
    const id = props.selected?.id;
    if (!engine || !data || !id || flownTo.current === id) return;
    if (props.selected?.type === 'line') {
      const line = data.lines.find((l) => l.id === id);
      if (!line) return;
      engine.flyToLine(line.a, line.b);
    } else {
      const shape = [...data.spots, ...data.guides].find((s) => s.id === id);
      const g = shape?.geometry;
      const first = g?.type === 'Point' ? g.coordinates : g?.type === 'Polygon' ? g.coordinates[0][0] : g?.type === 'LineString' ? g.coordinates[0] : undefined;
      if (!first) return;
      engine.flyToPoint(first, 600);
    }
    flownTo.current = id;
  }, [engine, data, props.selected?.id]);

  const locate = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (p) => engine?.flyToPoint([p.coords.longitude, p.coords.latitude], 1500),
      (error) => dispatch(showWarningNotification(error.code === error.PERMISSION_DENIED ? text.denied : text.notFound)),
    );
  };

  const onSearchResult = (place: View2D) => {
    if (place.zoom < MIN_3D_ZOOM) {
      leavingTo2d.current = true;
      props.onExit(place);
      return;
    }
    engine?.flyToCamera({
      lon: place.longitude,
      lat: place.latitude,
      distance: zoomToDistance(place.zoom, place.latitude, height()),
      heading: engine.getCamera().heading,
      pitch: 45,
    });
  };

  const backTo2d = () => {
    leavingTo2d.current = true;
    props.onExit(view2dFrom3d(engine?.getCamera() ?? lastCamera.current, height()));
  };

  const view: ViewOptions = { quality: quality.value as Quality, contours: contours.value, photos: photos.value };
  const focus = Boolean(props.drawing?.focus);
  const shown = ready && !props.leaving;

  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        // Over the 2D map and its controls, under the page's own.
        zIndex: 2,
        overflow: 'hidden',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        opacity: props.leaving ? 0 : 1,
        transition: `opacity ${FADE_MS}ms ease`,
        pointerEvents: props.leaving ? 'none' : undefined,
        ...mapControlsSx,
        '& .map3d-label': {
          position: 'absolute',
          left: 0,
          top: 0,
          px: 0.9,
          py: 0.2,
          borderRadius: 999,
          bgcolor: 'rgba(255,255,255,0.92)',
          border: `1.5px solid ${appColors.lineStrokeColor}`,
          color: ui.text,
          fontSize: 12,
          fontWeight: 700,
          whiteSpace: 'nowrap',
          cursor: 'pointer',
          pointerEvents: 'auto',
          boxShadow: shadow.chip,
        },
        '& .map3d-label.selected': { borderColor: appColors.slackmapBlue, bgcolor: ui.blueTint },
      }}
    >
      <Box
        ref={container}
        sx={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          background: 'linear-gradient(#5d8fcc 0%, #a9c6e6 45%, #e4ecf3 70%)',
          opacity: shown ? 1 : 0,
          transition: `opacity ${FADE_MS}ms ease`,
        }}
      />
      {props.search && !focus && <Search3D onResult={onSearchResult} />}
      {!(focus && props.phone) && (
        <Controls3D
          heading={heading}
          showZoom={!props.phone}
          bottom={props.controlsBottom}
          view={view}
          onView={(v) => {
            if (v.quality) quality.set(v.quality);
            if (v.contours !== undefined) contours.set(v.contours);
            if (v.photos !== undefined) photos.set(v.photos);
          }}
          onNorth={() => engine?.resetNorth()}
          onZoom={(f) => engine?.zoomBy(f)}
          onLocate={locate}
        />
      )}
      {!ready && !props.leaving && <Chip sx={{ top: '45%', left: '50%', transform: 'translateX(-50%)' }}>{text.loading3d}</Chip>}
      {ready && status.loading && !status.failed && <Chip sx={{ top: '45%', left: '50%', transform: 'translateX(-50%)' }}>{text.loadingTerrain}</Chip>}
      {status.coarse !== undefined && !focus && (
        <Chip sx={{ top: 104, left: 'calc(var(--panel-inset, 0px) + 12px)' }}>{text.coarse(status.coarse)}</Chip>
      )}
      {slow && !lightHintSeen.value && quality.value === 'hd' && (
        <Chip sx={{ top: 144, left: '50%', transform: 'translateX(-50%)', whiteSpace: 'nowrap' }}>
          {text.slow}
          <Button size="small" onClick={() => quality.set('light')}>
            {text.switchToLight}
          </Button>
          <IconButton size="small" aria-label={text.dismiss} onClick={() => lightHintSeen.set(true)}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Chip>
      )}
      {(contextLost || status.failed) && (
        <Box sx={{ position: 'absolute', inset: 0, zIndex: 5, display: 'grid', placeItems: 'center', bgcolor: contextLost ? ui.backdrop : undefined }}>
          <Box sx={{ p: 2, borderRadius: '12px', bgcolor: '#fff', boxShadow: shadow.float, display: 'grid', gap: 1.25, justifyItems: 'center', textAlign: 'center', maxWidth: 300 }}>
            <Typography sx={{ fontWeight: 700 }}>{contextLost ? text.paused : text.terrainFailed}</Typography>
            {status.failed && !contextLost && (
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {text.serverDown}
              </Typography>
            )}
            <Button variant="contained" onClick={backTo2d} sx={{ bgcolor: appColors.slackmapBlue }}>
              {text.backTo2d}
            </Button>
          </Box>
        </Box>
      )}
      <Attribution3D sources={status.sources} />
    </Box>
  );
}
