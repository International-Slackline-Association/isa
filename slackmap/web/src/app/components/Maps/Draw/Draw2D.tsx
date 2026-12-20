import { MutableRefObject, PointerEvent as ReactPointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Layer, Marker, Source, useMap } from 'react-map-gl/mapbox';

import { distance } from '@turf/turf';
import type { MapMouseEvent } from 'mapbox-gl';
import type { Feature, FeatureCollection, Position } from 'geojson';

import { Draft, DraftFeature, DraftPreview, DrawHandlers, DrawSurface } from './draft';
import { GHOST, hasPin, hintHtml, midpointHtml, vertexHtml } from './handles';

const CLICK_PX = 4;
const HANDLE_CLASS = 'draw2d-handle';

type Gesture = { f: number; v: number; mid: boolean; x: number; y: number; grab: { x: number; y: number }; moved: boolean };

const m = (a: Position, b: Position) => distance(a, b, { units: 'meters' });
const midpoint = (a: Position, b: Position): Position => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const lineFeature = (coords: Position[], role: string): Feature => ({ type: 'Feature', properties: { role }, geometry: { type: 'LineString', coordinates: coords } });

const shapes = (d: Draft, cursor?: Position): FeatureCollection => {
  const out: Feature[] = [];
  for (const g of d.ghost) {
    if (g.coords.length >= 2) out.push(lineFeature(g.kind === 'area' ? [...g.coords, g.coords[0]] : g.coords, 'ghost'));
  }
  d.features.forEach((f, i) => {
    if (f.kind === 'area' && i !== d.active && f.coords.length >= 3) {
      out.push({ type: 'Feature', properties: { role: 'area' }, geometry: { type: 'Polygon', coordinates: [[...f.coords, f.coords[0]]] } });
    } else if (f.kind !== 'point' && f.coords.length >= 2) out.push(lineFeature(f.coords, f.kind === 'line' ? 'line' : 'path'));
  });
  const active = d.active !== undefined ? d.features[d.active] : undefined;
  if (active?.coords.length && cursor && !d.locked) {
    const last = active.coords[active.coords.length - 1];
    out.push(lineFeature(active.kind === 'area' && active.coords.length >= 2 ? [last, cursor, active.coords[0]] : [last, cursor], 'preview'));
  }
  return { type: 'FeatureCollection', features: out };
};

const previewOf = (d: Draft, cursor?: Position): DraftPreview | undefined => {
  const index = d.active ?? d.selected?.f;
  const f = index !== undefined ? d.features[index] : undefined;
  if (!f || d.locked) return undefined;
  const coords = d.active === index && cursor ? [...f.coords, cursor] : f.coords;
  if (coords.length < 2 || (f.kind !== 'line' && f.kind !== 'path')) return undefined;
  let length = 0;
  for (let i = 1; i < coords.length; i++) length += m(coords[i - 1], coords[i]);
  return { length };
};

export const Draw2D = (props: { phone: boolean; handlers: MutableRefObject<DrawHandlers | undefined>; onSurface: (surface?: DrawSurface) => void }) => {
  const { current: mapRef } = useMap();
  const map = mapRef?.getMap();
  const [draft, setDraft] = useState<Draft>();
  const [cursor, setCursor] = useState<Position>();
  const latest = useRef({ draft, phone: props.phone });
  latest.current = { draft, phone: props.phone };
  const flying = useRef(false);
  const followed = useRef(false);
  const gesture = useRef<Gesture>(undefined);
  const editable = Boolean(draft && !draft.locked);

  const send = () => props.handlers.current;

  const surface = useMemo<DrawSurface | undefined>(
    () =>
      map && {
        setDraft: (d) => {
          setDraft(d);
          if (!d || d.active === undefined || d.locked) setCursor(undefined);
          else if (latest.current.phone) setCursor([map.getCenter().lng, map.getCenter().lat]);
        },
        centreLonLat: () => [map.getCenter().lng, map.getCenter().lat],
        centreOn: (p) => {
          flying.current = true;
          map.easeTo({ center: p as [number, number], duration: 450 });
        },
      },
    [map],
  );

  useEffect(() => {
    if (!surface) return;
    props.onSurface(surface);
    return () => props.onSurface(undefined);
  }, [surface]);

  useEffect(() => {
    if (!map || !editable) return;
    const canvas = map.getCanvas();
    if (!props.phone) canvas.style.cursor = 'crosshair';
    map.doubleClickZoom.disable();

    const onClick = (e: MapMouseEvent) => {
      if (props.phone || (e.originalEvent.target as Element).closest?.(`.${HANDLE_CLASS}`)) return;
      send()?.place([e.lngLat.lng, e.lngLat.lat]);
    };
    const onMouseMove = (e: MapMouseEvent) => {
      if (!props.phone && latest.current.draft?.active !== undefined) setCursor([e.lngLat.lng, e.lngLat.lat]);
    };
    const onMove = () => {
      const d = latest.current.draft;
      if (!props.phone || !d || d.locked || flying.current) return;
      const p: Position = [map.getCenter().lng, map.getCenter().lat];
      const sel = d.selected;
      if (sel && d.features[sel.f]) {
        const features = d.features.map((f, i) => (i === sel.f ? { ...f, coords: f.coords.map((c, j) => (j === sel.v ? p : c)) } : f));
        setDraft({ ...d, features });
        send()?.change(features, false);
        followed.current = true;
      } else if (d.active !== undefined) setCursor(p);
    };
    const onMoveEnd = () => {
      flying.current = false;
      const d = latest.current.draft;
      if (followed.current && d) send()?.change(d.features, true);
      followed.current = false;
    };
    map.on('click', onClick);
    map.on('mousemove', onMouseMove);
    map.on('move', onMove);
    map.on('moveend', onMoveEnd);
    return () => {
      canvas.style.cursor = '';
      map.doubleClickZoom.enable();
      map.off('click', onClick);
      map.off('mousemove', onMouseMove);
      map.off('move', onMove);
      map.off('moveend', onMoveEnd);
    };
  }, [map, editable, props.phone]);

  useEffect(() => {
    if (draft) send()?.preview(previewOf(draft, cursor));
  }, [draft, cursor]);

  const coordOf = (d: Draft, f: number, v: number, mid: boolean) => {
    const c = d.features[f].coords;
    return mid ? midpoint(c[v], c[(v + 1) % c.length]) : c[v];
  };

  const insertVertex = (d: Draft, f: number, segment: number) => {
    const coords = [...d.features[f].coords];
    coords.splice(segment + 1, 0, coordOf(d, f, segment, true));
    return d.features.map((x, i) => (i === f ? { ...x, coords } : x));
  };

  const moveVertex = (features: DraftFeature[], f: number, v: number, p: Position) =>
    features.map((x, i) => (i === f ? { ...x, coords: x.coords.map((c, j) => (j === v ? p : c)) } : x));

  const pickHandle = (f: number, v: number, mid: boolean) => {
    const d = latest.current.draft;
    if (!d || d.locked) return;
    if (mid) {
      const features = insertVertex(d, f, v);
      setDraft({ ...d, features, selected: { f, v: v + 1 } });
      send()?.change(features, true, { f, v: v + 1 });
    } else send()?.vertex(f, v);
  };

  const onHandleDown = (e: ReactPointerEvent, f: number, v: number, mid: boolean) => {
    const d = latest.current.draft;
    if (!map || !d || d.locked || props.phone || e.button !== 0) return;
    e.stopPropagation();
    map.dragPan.disable();
    const rect = map.getContainer().getBoundingClientRect();
    const at = map.project(coordOf(d, f, v, mid) as [number, number]);
    gesture.current = { f, v, mid, x: e.clientX, y: e.clientY, grab: { x: at.x - (e.clientX - rect.left), y: at.y - (e.clientY - rect.top) }, moved: false };

    const positionAt = (ev: PointerEvent): Position => {
      const g = gesture.current!;
      const p = map.unproject([ev.clientX - rect.left + g.grab.x, ev.clientY - rect.top + g.grab.y]);
      return [p.lng, p.lat];
    };
    const move = (ev: PointerEvent) => {
      const g = gesture.current;
      const cur = latest.current.draft;
      if (!g || !cur) return;
      if (!g.moved && Math.hypot(ev.clientX - g.x, ev.clientY - g.y) < CLICK_PX) return;
      let features = cur.features;
      if (!g.moved && g.mid) {
        features = insertVertex(cur, g.f, g.v);
        g.v += 1;
        g.mid = false;
      }
      g.moved = true;
      features = moveVertex(features, g.f, g.v, positionAt(ev));
      setDraft({ ...cur, features, selected: { f: g.f, v: g.v } });
      send()?.change(features, false);
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      map.dragPan.enable();
      const g = gesture.current;
      gesture.current = undefined;
      const cur = latest.current.draft;
      if (!g || !cur) return;
      if (g.moved) send()?.change(cur.features, true);
      else pickHandle(g.f, g.v, g.mid);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const data = useMemo(() => (draft ? shapes(draft, cursor) : undefined), [draft, cursor]);
  if (!draft || !data) return null;

  const handle = (key: string, at: Position, html: string, h?: { f: number; v: number; mid: boolean }) => (
    <Marker key={key} longitude={at[0]} latitude={at[1]} anchor="center" style={{ zIndex: h && !h.mid ? 2 : 1 }}>
      <div
        className={h ? HANDLE_CLASS : undefined}
        style={{ position: 'relative', width: 0, height: 0, pointerEvents: h ? 'auto' : 'none', cursor: h && !props.phone ? 'grab' : undefined, touchAction: 'none' }}
        onPointerDown={h && ((e) => onHandleDown(e, h.f, h.v, h.mid))}
        onClick={h && props.phone ? () => pickHandle(h.f, h.v, h.mid) : undefined}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </Marker>
  );

  return (
    <>
      <Source id="draw2d" type="geojson" data={data}>
        <Layer id="draw2d-fill" type="fill" filter={['==', ['get', 'role'], 'area']} paint={{ 'fill-color': draft.color, 'fill-opacity': 0.25 }} />
        <Layer
          id="draw2d-ghost"
          type="line"
          filter={['==', ['get', 'role'], 'ghost']}
          paint={{ 'line-color': GHOST, 'line-width': 3, 'line-dasharray': [2, 1.5] }}
        />
        <Layer
          id="draw2d-shape"
          type="line"
          filter={['in', ['get', 'role'], ['literal', ['line', 'path', 'area']]]}
          layout={{ 'line-cap': 'round', 'line-join': 'round' }}
          paint={{ 'line-color': draft.color, 'line-width': ['case', ['==', ['get', 'role'], 'line'], 4, 3.5] }}
        />
        <Layer
          id="draw2d-preview"
          type="line"
          filter={['==', ['get', 'role'], 'preview']}
          paint={{ 'line-color': draft.color, 'line-width': 2.5, 'line-dasharray': [2, 1.5] }}
        />
      </Source>
      {draft.features.flatMap((f, fi) => {
        const out = f.coords.map((c, vi) => {
          const selected = draft.selected?.f === fi && draft.selected.v === vi;
          return handle(`v-${fi}-${vi}`, c, vertexHtml(f.kind, draft.color, vi, selected), editable ? { f: fi, v: vi, mid: false } : undefined);
        });
        if (!editable || hasPin(f.kind) || fi === draft.active || f.coords.length < 2) return out;
        const segments = f.kind === 'area' ? f.coords.length : f.coords.length - 1;
        for (let s = 0; s < segments; s++) out.push(handle(`m-${fi}-${s}`, coordOf(draft, fi, s, true), midpointHtml(draft.color), { f: fi, v: s, mid: true }));
        return out;
      })}
      {draft.hints.map((h, i) => handle(`h-${i}`, h, hintHtml()))}
    </>
  );
};
