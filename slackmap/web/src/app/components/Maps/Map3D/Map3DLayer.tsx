// The 3D map over a page's 2D map, which stays alive underneath: switching never reloads either map.
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';

import { Box } from '@mui/material';

import { messages } from 'i18n';
import { shadow, ui } from 'styles/theme/ui';

import { mapUrlSearchParams } from '../mapUtils';
import type { Map3DProps } from './index';
import { Camera3D, camera3dFrom2d, hasFineTerrain, isWebglAvailable, map3dUrlSearchParams, MIN_3D_ZOOM, View2D } from './mode';

const text = messages({
  loading3d: { en: 'Loading 3D…', es: 'Cargando 3D…', fr: 'Chargement 3D…', pt: 'Carregando 3D…' },
});

const Map3D = lazy(() => import('./index'));

const FADE_MS = 350;

export const useMap3dMode = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const available = isWebglAvailable();
  const camera = available ? map3dUrlSearchParams.parse(searchParams) : undefined;
  const [leave, setLeave] = useState(false);
  const [jumpTo, setJumpTo] = useState<View2D>();
  const [zoom, setZoom] = useState<number>();
  const [fine, setFine] = useState(false);
  const checked = useRef(0);
  const view2d = useRef<View2D>(undefined);

  const write = useCallback(
    (update: (next: URLSearchParams) => void) => {
      const next = new URLSearchParams(window.location.search);
      update(next);
      setSearchParams(next, { replace: true });
    },
    [setSearchParams],
  );

  const enter = useCallback(() => {
    const view = view2d.current;
    if (!view) return;
    setLeave(false);
    write((next) => {
      next.delete('map');
      next.set(map3dUrlSearchParams.key, map3dUrlSearchParams.stringify(camera3dFrom2d(view, window.innerHeight)));
    });
  }, [write]);

  const exit = useCallback(
    (view: View2D) => {
      setLeave(false);
      setJumpTo({ ...view, bearing: 0 });
      view2d.current = view;
      setZoom(view.zoom);
      write((next) => {
        next.delete(map3dUrlSearchParams.key);
        next.set('map', mapUrlSearchParams.stringify(view.longitude, view.latitude, view.zoom));
      });
    },
    [write],
  );

  const onIdle = useCallback(
    (c: Camera3D) => write((next) => next.set(map3dUrlSearchParams.key, map3dUrlSearchParams.stringify(c))),
    [write],
  );

  const on2dView = useCallback((view: View2D) => {
    view2d.current = view;
    setZoom(view.zoom);
    if (view.zoom < MIN_3D_ZOOM) {
      setFine(false);
      return;
    }
    const seq = ++checked.current;
    hasFineTerrain(view.longitude, view.latitude).then((ok) => seq === checked.current && setFine(ok));
  }, []);

  return {
    available,
    camera,
    is3d: Boolean(camera),
    canEnter: zoom !== undefined && zoom >= MIN_3D_ZOOM && fine,
    // The toggle: into 3D at once; out of it after the camera has tilted back down.
    setMode: (to3d: boolean) => (to3d ? enter() : setLeave(true)),
    leave,
    exit,
    onIdle,
    on2dView,
    jumpTo,
  };
};

export const Map3DLayer = (props: Omit<Map3DProps, 'camera' | 'leaving'> & { camera?: Camera3D }) => {
  const [kept, setKept] = useState(props.camera);
  useEffect(() => {
    if (props.camera) {
      setKept(props.camera);
      return;
    }
    const timer = setTimeout(() => setKept(undefined), FADE_MS);
    return () => clearTimeout(timer);
  }, [Boolean(props.camera)]);

  const camera = props.camera ?? kept;
  if (!camera) return null;
  return (
    <Suspense
      fallback={
        <Box sx={{ position: 'absolute', zIndex: 2, top: '45%', left: '50%', transform: 'translateX(-50%)', px: 1.25, py: 0.5, borderRadius: 999, bgcolor: '#fff', color: ui.text, fontSize: 13, fontWeight: 600, boxShadow: shadow.chip }}>
          {text.loading3d}
        </Box>
      }
    >
      <Map3D {...props} camera={camera} leaving={!props.camera} />
    </Suspense>
  );
};
