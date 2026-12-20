import { MutableRefObject, ReactNode, useEffect, useMemo, useRef, useState } from 'react';

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import UndoIcon from '@mui/icons-material/Undo';
import { Box, Button, IconButton, Stack, ToggleButton, ToggleButtonGroup } from '@mui/material';

import type { Feature, Position } from 'geojson';

import { appColors } from 'styles/theme/colors';
import { shadow, ui } from 'styles/theme/ui';

import {
  Draft,
  DraftFeature,
  DraftKind,
  DraftPreview,
  draftOf,
  DrawHandlers,
  DrawSurface,
  LineEstimate,
  featuresOf,
  isComplete,
  isDrawable,
  minCoords,
  newFeatureId,
} from './draft';

// Soft warnings only: none of them stops saving.
const LENGTH_OFF_RATIO = 0.2;
const COARSE_TERRAIN_M = 5;
const LEVEL_M = 2;

export type DrawEdit = {
  features: Feature[];
  // The saved geometry, drawn as a ghost while editing.
  original: Feature[];
  kinds: DraftKind[];
  color: string;
  enteredLength?: number;
  // The map is in use for drawing; otherwise the geometry is only shown.
  focus: boolean;
  onChange: (features: Feature[]) => void;
  // Phones: back out of the map step, and on to the details.
  onBack: () => void;
  nextLabel: string;
  canNext: boolean;
  onNext: () => void;
};

type State = { draft: DraftFeature[]; active?: number };

const m = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)} km` : `${Math.round(v)} m`);
const lineOf = (draft: DraftFeature[]) => draft.find((f) => f.kind === 'line');
const toolLabel: Record<DraftKind, string> = { line: 'Line', point: 'Point', path: 'Path', area: 'Area' };

// Metres between two positions, close enough for a hint.
const distance = (a: Position, b: Position) => {
  const k = Math.cos((((a[1] + b[1]) / 2) * Math.PI) / 180);
  return Math.hypot((b[0] - a[0]) * k, b[1] - a[1]) * 111_320;
};

const Pill = (props: { children: ReactNode; sx?: object }) => (
  <Box
    sx={{
      px: 1.5,
      py: 0.75,
      borderRadius: 999,
      bgcolor: '#fff',
      color: ui.text,
      fontSize: 13,
      fontWeight: 700,
      boxShadow: shadow.float,
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      ...props.sx,
    }}
  >
    {props.children}
  </Box>
);

const Chip = (props: { children: ReactNode; tone: 'warn' | 'ok' | 'info' }) => {
  const tones = {
    warn: { bgcolor: ui.warningTint, color: ui.warningInk, borderColor: '#E09A2C' },
    ok: { bgcolor: '#EAF7EA', color: '#1F6B1F', borderColor: appColors.slackmapGreen },
    info: { bgcolor: '#fff', color: ui.text, borderColor: ui.line },
  };
  return (
    <Box sx={{ px: 1, py: 0.4, borderRadius: 999, border: '1.5px solid', fontSize: 12, fontWeight: 700, boxShadow: shadow.chip, ...tones[props.tone] }}>
      {props.children}
    </Box>
  );
};

const Crosshair = (props: { label?: string }) => (
  <Box sx={{ position: 'absolute', zIndex: 2, left: '50%', top: '50%', width: 0, height: 0, pointerEvents: 'none' }}>
    <Box component="svg" viewBox="0 0 40 40" sx={{ position: 'absolute', width: 40, height: 40, left: -20, top: -20 }}>
      <circle cx="20" cy="20" r="9" fill="none" stroke="#fff" strokeWidth="4" />
      <circle cx="20" cy="20" r="9" fill="none" stroke={appColors.slackmapBlue} strokeWidth="2" />
      <path d="M2 20h9M29 20h9M20 2v9M20 29v9" stroke="#fff" strokeWidth="4" />
      <path d="M2 20h9M29 20h9M20 2v9M20 29v9" stroke={appColors.slackmapBlue} strokeWidth="2" />
    </Box>
    {props.label && <Pill sx={{ position: 'absolute', top: 28, transform: 'translateX(-50%)', fontSize: 12, py: 0.5 }}>{props.label}</Pill>}
  </Box>
);

const CursorHint = (props: { text: string }) => {
  const root = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ x: number; y: number }>();
  useEffect(() => {
    const move = (e: MouseEvent) => {
      const el = root.current?.parentElement;
      const target = e.target as Element;
      if (!el || !(target.tagName === 'CANVAS' || target.closest?.('.draw2d-handle')) || !el.contains(target)) {
        setAt(undefined);
        return;
      }
      const r = el.getBoundingClientRect();
      setAt({ x: e.clientX - r.left, y: e.clientY - r.top });
    };
    window.addEventListener('mousemove', move);
    return () => window.removeEventListener('mousemove', move);
  }, []);
  return (
    <Box ref={root} sx={{ position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none' }}>
      {at && <Pill sx={{ position: 'absolute', left: at.x + 16, top: at.y + 18, fontSize: 12, py: 0.5 }}>{props.text}</Pill>}
    </Box>
  );
};

export const DrawTool = (props: {
  surface?: DrawSurface;
  edit: DrawEdit;
  phone: boolean;
  handlers: MutableRefObject<DrawHandlers | undefined>;
  measure: (anchors: Position[]) => Promise<LineEstimate>;
}) => {
  const { surface, edit, phone } = props;
  const lineString = edit.kinds.includes('line') ? 'line' : 'path';
  const [state, setState] = useState<State>(() => ({ draft: draftOf(edit.features.filter(isDrawable), lineString) }));
  const [selected, setSelected] = useState<{ f: number; v: number }>();
  const [tool, setTool] = useState<DraftKind>(edit.kinds[0]);
  const [preview, setPreview] = useState<DraftPreview>();
  const [result, setResult] = useState<LineEstimate>();
  const history = useRef<State[]>([]);
  const committed = useRef(state);
  const sent = useRef(JSON.stringify(edit.features));
  const measureSeq = useRef(0);
  const latest = useRef(edit);
  latest.current = edit;
  const { draft, active } = state;

  // A change from outside (2D drawing, a reset) replaces the draft.
  useEffect(() => {
    const key = JSON.stringify(edit.features);
    if (key === sent.current) return;
    sent.current = key;
    const next = { draft: draftOf(edit.features.filter(isDrawable), lineString) };
    committed.current = next;
    history.current = [];
    setState(next);
    setSelected(undefined);
  }, [edit.features]);

  useEffect(() => {
    if (!edit.focus) {
      setSelected(undefined);
      history.current = [];
    }
  }, [edit.focus]);

  const publish = (next: State) => {
    const kept = latest.current.features.filter((f) => !isDrawable(f));
    const features = [...featuresOf(next.draft), ...kept];
    sent.current = JSON.stringify(features);
    latest.current.onChange(features);
  };

  const commit = (next: State) => {
    history.current.push(committed.current);
    committed.current = next;
    setState(next);
    publish(next);
  };

  const finish = () => {
    if (active === undefined) return;
    const f = draft[active];
    const next = isComplete(f) ? draft : draft.filter((_, i) => i !== active);
    commit({ draft: next, active: undefined });
  };

  const place = (p: Position) => {
    if (active !== undefined) {
      const f = draft[active];
      const coords = [...f.coords, p];
      const next = draft.map((x, i) => (i === active ? { ...x, coords } : x));
      commit({ draft: next, active: f.kind === 'line' && coords.length === 2 ? undefined : active });
      return;
    }
    if (tool === 'line' && lineOf(draft)) return;
    const created: DraftFeature = { kind: tool, coords: [p], source: { type: 'Feature', id: newFeatureId(), properties: {}, geometry: null as never } };
    commit({ draft: [...draft, created], active: tool === 'point' ? undefined : draft.length });
  };

  const select = (f: number, v: number) => {
    const c = draft[f]?.coords[v];
    if (!c) return;
    if (active === f) {
      const feature = draft[f];
      const closes = feature.kind === 'area' && v === 0 && feature.coords.length >= 3;
      const ends = feature.kind === 'path' && v === feature.coords.length - 1 && feature.coords.length >= 2;
      if (closes || ends) {
        finish();
        return;
      }
    }
    if (selected?.f === f && selected.v === v) {
      setSelected(undefined);
      return;
    }
    setSelected({ f, v });
    if (phone) surface?.centreOn(c);
  };

  const removeSelected = () => {
    if (!selected) return;
    const f = draft[selected.f];
    const coords = f.coords.filter((_, i) => i !== selected.v);
    setSelected(undefined);
    if (f.kind === 'line' && coords.length) {
      commit({ draft: draft.map((x, i) => (i === selected.f ? { ...x, coords } : x)), active: selected.f });
      return;
    }
    if (coords.length < minCoords(f.kind)) {
      commit({ draft: draft.filter((_, i) => i !== selected.f), active: undefined });
      return;
    }
    commit({ draft: draft.map((x, i) => (i === selected.f ? { ...x, coords } : x)), active });
  };

  const deleteShape = () => {
    if (!selected) return;
    setSelected(undefined);
    commit({ draft: draft.filter((_, i) => i !== selected.f), active: undefined });
  };

  const undo = () => {
    const previous = history.current.pop();
    if (!previous) return;
    committed.current = previous;
    setSelected(undefined);
    setState(previous);
    publish(previous);
  };

  const placeHere = () => {
    const p = surface?.centreLonLat();
    if (p) place(p);
  };

  props.handlers.current = {
    place,
    vertex: select,
    change: (features, final, sel) => {
      const next = { draft: features, active };
      if (final) commit(next);
      else setState(next);
      if (sel) {
        setSelected(sel);
        const c = features[sel.f]?.coords[sel.v];
        if (phone && c) surface?.centreOn(c);
      }
    },
    preview: setPreview,
  };

  useEffect(() => {
    if (!edit.focus || phone) return;
    const onKey = (e: KeyboardEvent) => {
      // The form, its buttons and dialogs keep their own keys.
      if (e.target instanceof Element && e.target.closest('input, textarea, select, button, a, form, [role="dialog"], [contenteditable]')) return;
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') undo();
      else if (e.key === 'Enter' && active !== undefined) finish();
      else if (e.key === 'Escape' && (selected || active !== undefined)) selected ? setSelected(undefined) : finish();
      else if ((e.key === 'Delete' || e.key === 'Backspace') && selected) removeSelected();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const line = lineOf(draft);
  const anchors = line?.coords.length === 2 ? line.coords : undefined;
  useEffect(() => {
    if (!anchors) {
      setResult(undefined);
      return;
    }
    const seq = ++measureSeq.current;
    const timer = setTimeout(() => {
      props.measure(anchors)
        .then((r) => seq === measureSeq.current && setResult(r))
        .catch((error) => console.warn('Line not measured on the terrain', error));
    }, 250);
    return () => clearTimeout(timer);
  }, [JSON.stringify(anchors)]);

  const ghost = useMemo(
    () => (edit.focus && edit.original.length ? draftOf(edit.original.filter(isDrawable), lineString) : []),
    [edit.focus, JSON.stringify(edit.original)],
  );
  const hints = result?.higherGround?.flatMap((h) => (h ? [[h.lon, h.lat]] : [])) ?? [];

  useEffect(() => {
    const d: Draft = { features: draft, ghost, color: edit.color, active, selected, hints: edit.focus ? hints : [], locked: !edit.focus };
    surface?.setDraft(d);
  }, [surface, JSON.stringify(draft), ghost, edit.color, active, selected, edit.focus, JSON.stringify(hints)]);
  useEffect(() => () => surface?.setDraft(undefined), [surface]);

  if (!edit.focus) return null;

  const activeFeature = active !== undefined ? draft[active] : undefined;
  const drawingKind = activeFeature?.kind ?? (selected ? draft[selected.f]?.kind : tool);
  const letter = line ? (line.coords.length === 0 ? 'A' : 'B') : 'A';
  const selectedName = selected ? (draft[selected.f]?.kind === 'line' ? (selected.v === 0 ? 'A' : 'B') : 'the point') : '';
  const hint = (() => {
    if (selected) return `Drag to move ${selectedName}`;
    if (tool === 'line' || activeFeature?.kind === 'line') {
      if (!line || line.coords.length < 2) return `Click to place anchor ${letter}`;
      return 'Drag A or B to move them';
    }
    if (activeFeature?.kind === 'path') return 'Click along the trail, the last point to finish';
    if (activeFeature?.kind === 'area') return 'Click the corners, the first to close';
    if (tool === 'point') return 'Click to place the point';
    return `Click to start the ${toolLabel[tool].toLowerCase()}`;
  })();
  const aimLabel = selected ? `Move the map to move ${selectedName}` : draft.length === 0 ? 'Move the map to aim' : undefined;

  const moving = preview && (activeFeature?.kind === 'line' || selected);
  const numbers = (() => {
    if (drawingKind === 'line' || (line && !activeFeature && !selected && edit.kinds.includes('line'))) {
      const n = !moving && result && anchors ? { length: result.length, maxHeight: result.maxHeight, heightDiff: result.heightDiff } : preview;
      if (!n) return undefined;
      const level = n.heightDiff !== undefined && Math.abs(n.heightDiff) < LEVEL_M;
      return (
        <>
          <span>{m(n.length)}</span>
          {n.maxHeight !== undefined && <span>{m(n.maxHeight)} high</span>}
          {n.heightDiff !== undefined && (
            <Box component="span" sx={{ color: level ? '#1F8A1F' : undefined }}>
              Δ {Math.round(Math.abs(n.heightDiff))} m{level && ' · level'}
            </Box>
          )}
          <Box component="span" sx={{ color: ui.muted, fontWeight: 600 }}>
            estimated
          </Box>
        </>
      );
    }
    if (drawingKind === 'path' && preview && preview.length >= 1) {
      return (
        <>
          <span>{m(preview.length)}</span>
          {preview.climb !== undefined && <span>↑ {Math.round(preview.climb)} m</span>}
        </>
      );
    }
    return undefined;
  })();

  const chips: { text: string; tone: 'warn' | 'ok' | 'info' }[] = [];
  if (result && anchors && !moving) {
    if (result.length < 5 || result.length > 3000) chips.push({ text: `⚠ lines are 5 to 3000 m long`, tone: 'warn' });
    chips.push(result.throughTerrain ? { text: '⚠ passes through the terrain', tone: 'warn' } : { text: '✓ clear of terrain', tone: 'ok' });
    if (edit.enteredLength && Math.abs(result.length - edit.enteredLength) / edit.enteredLength > LENGTH_OFF_RATIO) {
      chips.push({ text: `⚠ far from the entered length (${Math.round(edit.enteredLength)} m)`, tone: 'warn' });
    }
    if (result.resolution > COARSE_TERRAIN_M) chips.push({ text: `◐ coarse terrain here (${Math.round(result.resolution)} m)`, tone: 'info' });
    result.higherGround?.forEach((h, i) => {
      if (h) chips.push({ text: `● higher ground ${Math.round(h.distance)} m from ${i ? 'B' : 'A'} (+${Math.round(h.gain)} m)`, tone: 'ok' });
    });
    const was = lineOf(ghost);
    if (was?.coords.length === 2) {
      const before = distance(was.coords[0], was.coords[1]);
      if (Math.abs(before - result.length) > 1) chips.push({ text: `${Math.round(before)} → ${Math.round(result.length)} m`, tone: 'info' });
    }
  }

  const canPlace = !(tool === 'line' && line && line.coords.length >= 2 && !activeFeature);
  const placeLabel = (() => {
    const kind = activeFeature?.kind ?? tool;
    if (kind === 'line') return `Place ${letter} here`;
    if (kind === 'point') return 'Place point here';
    if (!activeFeature) return `Start ${toolLabel[kind].toLowerCase()} here`;
    return kind === 'area' ? 'Add corner here' : 'Add point here';
  })();
  const canFinish = activeFeature && activeFeature.kind !== 'line' && isComplete(activeFeature);
  const top = 12;

  return (
    <>
      {phone ? <Crosshair label={aimLabel} /> : <CursorHint text={hint} />}
      <Stack
        direction="row"
        spacing={1}
        sx={{ position: 'absolute', zIndex: 3, top, left: 'calc(var(--panel-inset, 0px) + 12px)', right: 'calc(var(--card-inset, 0px) + 12px)', alignItems: 'center' }}
      >
        {phone && (
          <IconButton aria-label="Back" onClick={edit.onBack} sx={{ bgcolor: '#fff', boxShadow: shadow.float, '&:hover': { bgcolor: '#fff' } }}>
            <ArrowBackIcon fontSize="small" />
          </IconButton>
        )}
        <Box sx={{ flex: 1 }} />
        <IconButton
          aria-label="Undo"
          disabled={history.current.length === 0}
          onClick={undo}
          sx={{ bgcolor: '#fff', boxShadow: shadow.float, '&:hover': { bgcolor: '#fff' }, '&.Mui-disabled': { bgcolor: '#fff', opacity: 0.6 } }}
        >
          <UndoIcon fontSize="small" />
        </IconButton>
        {phone && (
          <Button
            variant="contained"
            disabled={!edit.canNext}
            onClick={() => {
              finish();
              setSelected(undefined);
              edit.onNext();
            }}
            sx={{ bgcolor: appColors.slackmapBlue, boxShadow: shadow.float, '&:hover': { bgcolor: ui.blue }, '&.Mui-disabled': { bgcolor: '#fff', opacity: 0.8 } }}
          >
            {edit.nextLabel}
          </Button>
        )}
      </Stack>

      <Stack
        spacing={1}
        sx={{
          position: 'absolute',
          zIndex: 3,
          left: 'calc(var(--panel-inset, 0px) + 12px)',
          right: phone ? 12 : 'auto',
          bottom: phone ? `calc(12px + env(safe-area-inset-bottom, 0px))` : 34,
          alignItems: phone ? 'stretch' : 'flex-start',
          maxWidth: phone ? undefined : 'min(640px, calc(100% - 120px))',
        }}
      >
        {chips.length > 0 && (
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
            {chips.map((c) => (
              <Chip key={c.text} tone={c.tone}>
                {c.text}
              </Chip>
            ))}
          </Stack>
        )}
        {numbers && <Pill sx={{ display: 'flex', gap: 1.5, alignSelf: phone ? 'stretch' : 'flex-start', justifyContent: 'center' }}>{numbers}</Pill>}
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
          {edit.kinds.length > 1 && !activeFeature && !selected && (
            <ToggleButtonGroup
              exclusive
              size="small"
              value={tool}
              onChange={(_, v) => v && setTool(v)}
              sx={{ bgcolor: '#fff', boxShadow: shadow.float, borderRadius: 999, '& .MuiToggleButton-root': { px: 1.5, fontWeight: 700, border: 0, borderRadius: 999 }, '& .Mui-selected': { color: '#fff !important', bgcolor: `${appColors.slackmapBlue} !important` } }}
            >
              {edit.kinds.map((k) => (
                <ToggleButton key={k} value={k}>
                  {toolLabel[k]}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          )}
          {selected && (
            <>
              <Button variant="outlined" onClick={removeSelected} sx={{ bgcolor: '#fff', boxShadow: shadow.float, '&:hover': { bgcolor: '#fff' } }}>
                Remove point
              </Button>
              {draft[selected.f]?.kind !== 'line' && draft[selected.f]?.kind !== 'point' && (
                <Button variant="outlined" color="error" onClick={deleteShape} sx={{ bgcolor: '#fff', boxShadow: shadow.float, '&:hover': { bgcolor: '#fff' } }}>
                  Delete {toolLabel[draft[selected.f].kind].toLowerCase()}
                </Button>
              )}
              {phone && (
                <Button variant="contained" onClick={() => setSelected(undefined)} sx={{ flex: 1, bgcolor: appColors.slackmapBlue }}>
                  Done moving
                </Button>
              )}
            </>
          )}
          {!selected && canFinish && (
            <Button variant="outlined" onClick={finish} sx={{ bgcolor: '#fff', boxShadow: shadow.float, '&:hover': { bgcolor: '#fff' } }}>
              {activeFeature?.kind === 'area' ? 'Close area' : 'Finish path'}
            </Button>
          )}
          {phone && !selected && canPlace && (
            <Button variant="contained" size="large" onClick={placeHere} sx={{ flex: 1, bgcolor: appColors.slackmapBlue, boxShadow: shadow.float }}>
              {placeLabel}
            </Button>
          )}
          {phone && !selected && line && line.coords.length === 2 && !activeFeature && (
            <Stack direction="row" spacing={1} sx={{ flex: 1 }}>
              {(['A', 'B'] as const).map((name, v) => (
                <Button key={name} variant="outlined" onClick={() => select(draft.indexOf(line), v)} sx={{ flex: 1, bgcolor: '#fff', boxShadow: shadow.float, fontWeight: 800 }}>
                  Move {name}
                </Button>
              ))}
            </Stack>
          )}
        </Stack>
      </Stack>
    </>
  );
};
