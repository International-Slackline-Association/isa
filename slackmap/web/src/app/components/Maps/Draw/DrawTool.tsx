import { MutableRefObject, ReactNode, useEffect, useMemo, useRef, useState } from 'react';

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import UndoIcon from '@mui/icons-material/Undo';
import { Box, Button, IconButton, Stack, ToggleButton, ToggleButtonGroup } from '@mui/material';

import type { Feature, Position } from 'geojson';

import { Text, locale, messages } from 'i18n';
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

type Kind = DraftKind;
const the = {
  en: { line: 'the line', point: 'the point', path: 'the path', area: 'the area' },
  es: { line: 'la línea', point: 'el punto', path: 'el camino', area: 'el área' },
  fr: { line: 'la ligne', point: 'le point', path: 'le chemin', area: 'la zone' },
  pt: { line: 'a linha', point: 'o ponto', path: 'o caminho', area: 'a área' },
};

const text = messages({
  line: { en: 'Line', es: 'Línea', fr: 'Ligne', pt: 'Linha' },
  point: { en: 'Point', es: 'Punto', fr: 'Point', pt: 'Ponto' },
  path: { en: 'Path', es: 'Camino', fr: 'Chemin', pt: 'Caminho' },
  area: { en: 'Area', es: 'Área', fr: 'Zone', pt: 'Área' },
  dragAnchor: {
    en: (letter: string) => `Drag to move ${letter}`,
    es: (letter: string) => `Arrastra para mover ${letter}`,
    fr: (letter: string) => `Faites glisser pour déplacer ${letter}`,
    pt: (letter: string) => `Arraste para mover ${letter}`,
  },
  dragPoint: {
    en: 'Drag to move the point',
    es: 'Arrastra para mover el punto',
    fr: 'Faites glisser pour déplacer le point',
    pt: 'Arraste para mover o ponto',
  },
  placeAnchor: {
    en: (letter: string) => `Click to place anchor ${letter}`,
    es: (letter: string) => `Haz clic para colocar el anclaje ${letter}`,
    fr: (letter: string) => `Cliquez pour placer l’ancrage ${letter}`,
    pt: (letter: string) => `Clique para colocar a ancoragem ${letter}`,
  },
  dragAOrB: {
    en: 'Drag A or B to move them',
    es: 'Arrastra A o B para moverlos',
    fr: 'Faites glisser A ou B pour les déplacer',
    pt: 'Arraste A ou B para movê-los',
  },
  clickTrail: {
    en: 'Click along the trail, the last point to finish',
    es: 'Haz clic a lo largo del camino, en el último punto para terminar',
    fr: 'Cliquez le long du chemin, sur le dernier point pour terminer',
    pt: 'Clique ao longo do caminho, no último ponto para terminar',
  },
  clickCorners: {
    en: 'Click the corners, the first to close',
    es: 'Haz clic en las esquinas, en la primera para cerrar',
    fr: 'Cliquez sur les coins, sur le premier pour fermer',
    pt: 'Clique nos cantos, no primeiro para fechar',
  },
  clickPoint: {
    en: 'Click to place the point',
    es: 'Haz clic para colocar el punto',
    fr: 'Cliquez pour placer le point',
    pt: 'Clique para colocar o ponto',
  },
  clickToStart: {
    en: (kind: Kind) => `Click to start ${the.en[kind]}`,
    es: (kind: Kind) => `Haz clic para empezar ${the.es[kind]}`,
    fr: (kind: Kind) => `Cliquez pour commencer ${the.fr[kind]}`,
    pt: (kind: Kind) => `Clique para começar ${the.pt[kind]}`,
  },
  aimAnchor: {
    en: (letter: string) => `Move the map to move ${letter}`,
    es: (letter: string) => `Mueve el mapa para mover ${letter}`,
    fr: (letter: string) => `Déplacez la carte pour déplacer ${letter}`,
    pt: (letter: string) => `Mova o mapa para mover ${letter}`,
  },
  aimPoint: {
    en: 'Move the map to move the point',
    es: 'Mueve el mapa para mover el punto',
    fr: 'Déplacez la carte pour déplacer le point',
    pt: 'Mova o mapa para mover o ponto',
  },
  aim: { en: 'Move the map to aim', es: 'Mueve el mapa para apuntar', fr: 'Déplacez la carte pour viser', pt: 'Mova o mapa para mirar' },
  high: {
    en: (height: string) => `${height} high`,
    es: (height: string) => `${height} de altura`,
    fr: (height: string) => `${height} de haut`,
    pt: (height: string) => `${height} de altura`,
  },
  heightDiff: {
    en: (m: number) => `Δ ${m} m`,
    es: (m: number) => `Δ ${m} m`,
    fr: (m: number) => `Δ ${m} m`,
    pt: (m: number) => `Δ ${m} m`,
  },
  climb: {
    en: (m: number) => `↑ ${m} m`,
    es: (m: number) => `↑ ${m} m`,
    fr: (m: number) => `↑ ${m} m`,
    pt: (m: number) => `↑ ${m} m`,
  },
  level: { en: ' · level', es: ' · a nivel', fr: ' · à niveau', pt: ' · nivelada' },
  estimated: { en: 'estimated', es: 'estimado', fr: 'estimé', pt: 'estimado' },
  lengthRange: {
    en: '⚠ lines are 5 to 3000 m long',
    es: '⚠ las líneas miden de 5 a 3000 m',
    fr: '⚠ les lignes font de 5 à 3000 m',
    pt: '⚠ as linhas têm de 5 a 3000 m',
  },
  throughTerrain: {
    en: '⚠ passes through the terrain',
    es: '⚠ atraviesa el terreno',
    fr: '⚠ traverse le relief',
    pt: '⚠ atravessa o terreno',
  },
  clear: {
    en: '✓ clear of terrain',
    es: '✓ libre del terreno',
    fr: '✓ dégagée du relief',
    pt: '✓ livre do terreno',
  },
  farFromEntered: {
    en: (m: number) => `⚠ far from the entered length (${m} m)`,
    es: (m: number) => `⚠ lejos de la longitud indicada (${m} m)`,
    fr: (m: number) => `⚠ loin de la longueur saisie (${m} m)`,
    pt: (m: number) => `⚠ longe do comprimento informado (${m} m)`,
  },
  coarse: {
    en: (m: number) => `◐ coarse terrain here (${m} m)`,
    es: (m: number) => `◐ terreno poco detallado aquí (${m} m)`,
    fr: (m: number) => `◐ relief peu précis ici (${m} m)`,
    pt: (m: number) => `◐ terreno pouco detalhado aqui (${m} m)`,
  },
  higherGround: {
    en: (distance: number, anchor: string, gain: number) => `● higher ground ${distance} m from ${anchor} (+${gain} m)`,
    es: (distance: number, anchor: string, gain: number) => `● terreno más alto a ${distance} m de ${anchor} (+${gain} m)`,
    fr: (distance: number, anchor: string, gain: number) => `● terrain plus haut à ${distance} m de ${anchor} (+${gain} m)`,
    pt: (distance: number, anchor: string, gain: number) => `● terreno mais alto a ${distance} m de ${anchor} (+${gain} m)`,
  },
  lengthChange: {
    en: (before: number, after: number) => `${before} → ${after} m`,
    es: (before: number, after: number) => `${before} → ${after} m`,
    fr: (before: number, after: number) => `${before} → ${after} m`,
    pt: (before: number, after: number) => `${before} → ${after} m`,
  },
  placeAnchorHere: {
    en: (letter: string) => `Place ${letter} here`,
    es: (letter: string) => `Colocar ${letter} aquí`,
    fr: (letter: string) => `Placer ${letter} ici`,
    pt: (letter: string) => `Colocar ${letter} aqui`,
  },
  placePointHere: { en: 'Place point here', es: 'Colocar punto aquí', fr: 'Placer le point ici', pt: 'Colocar ponto aqui' },
  startHere: {
    en: (kind: Kind) => `Start ${the.en[kind].slice(4)} here`,
    es: (kind: Kind) => `Empezar ${the.es[kind]} aquí`,
    fr: (kind: Kind) => `Commencer ${the.fr[kind]} ici`,
    pt: (kind: Kind) => `Começar ${the.pt[kind]} aqui`,
  },
  addCorner: { en: 'Add corner here', es: 'Agregar esquina aquí', fr: 'Ajouter un coin ici', pt: 'Adicionar canto aqui' },
  addPoint: { en: 'Add point here', es: 'Agregar punto aquí', fr: 'Ajouter un point ici', pt: 'Adicionar ponto aqui' },
  back: { en: 'Back', es: 'Atrás', fr: 'Retour', pt: 'Voltar' },
  undo: { en: 'Undo', es: 'Deshacer', fr: 'Annuler', pt: 'Desfazer' },
  removePoint: { en: 'Remove point', es: 'Quitar punto', fr: 'Retirer le point', pt: 'Remover ponto' },
  deleteShape: {
    en: (kind: Kind) => `Delete ${the.en[kind].slice(4)}`,
    es: (kind: Kind) => `Eliminar ${the.es[kind]}`,
    fr: (kind: Kind) => `Supprimer ${the.fr[kind]}`,
    pt: (kind: Kind) => `Excluir ${the.pt[kind]}`,
  },
  doneMoving: { en: 'Done moving', es: 'Listo', fr: 'Terminé', pt: 'Pronto' },
  closeArea: { en: 'Close area', es: 'Cerrar área', fr: 'Fermer la zone', pt: 'Fechar área' },
  finishPath: { en: 'Finish path', es: 'Terminar camino', fr: 'Terminer le chemin', pt: 'Terminar caminho' },
  move: {
    en: (letter: string) => `Move ${letter}`,
    es: (letter: string) => `Mover ${letter}`,
    fr: (letter: string) => `Déplacer ${letter}`,
    pt: (letter: string) => `Mover ${letter}`,
  },
});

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
  nextLabel: Text;
  canNext: boolean;
  onNext: () => void;
};

type State = { draft: DraftFeature[]; active?: number };

const m = (v: number) =>
  v >= 1000
    ? `${(v / 1000).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`
    : `${Math.round(v)} m`;
const lineOf = (draft: DraftFeature[]) => draft.find((f) => f.kind === 'line');
const toolLabel: Record<DraftKind, Text> = { line: text.line, point: text.point, path: text.path, area: text.area };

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

const Crosshair = (props: { label?: Text }) => (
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

const CursorHint = (props: { text: Text }) => {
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
  const selectedAnchor = selected && draft[selected.f]?.kind === 'line' ? (selected.v === 0 ? 'A' : 'B') : undefined;
  const hint = (() => {
    if (selected) return selectedAnchor ? text.dragAnchor(selectedAnchor) : text.dragPoint;
    if (tool === 'line' || activeFeature?.kind === 'line') {
      if (!line || line.coords.length < 2) return text.placeAnchor(letter);
      return text.dragAOrB;
    }
    if (activeFeature?.kind === 'path') return text.clickTrail;
    if (activeFeature?.kind === 'area') return text.clickCorners;
    if (tool === 'point') return text.clickPoint;
    return text.clickToStart(tool);
  })();
  const aimLabel = selected
    ? selectedAnchor
      ? text.aimAnchor(selectedAnchor)
      : text.aimPoint
    : draft.length === 0
      ? text.aim
      : undefined;

  const moving = preview && (activeFeature?.kind === 'line' || selected);
  const numbers = (() => {
    if (drawingKind === 'line' || (line && !activeFeature && !selected && edit.kinds.includes('line'))) {
      const n = !moving && result && anchors ? { length: result.length, maxHeight: result.maxHeight, heightDiff: result.heightDiff } : preview;
      if (!n) return undefined;
      const level = n.heightDiff !== undefined && Math.abs(n.heightDiff) < LEVEL_M;
      return (
        <>
          <span>{m(n.length)}</span>
          {n.maxHeight !== undefined && <span>{text.high(m(n.maxHeight))}</span>}
          {n.heightDiff !== undefined && (
            <Box component="span" sx={{ color: level ? '#1F8A1F' : undefined }}>
              {text.heightDiff(Math.round(Math.abs(n.heightDiff)))}
              {level && text.level}
            </Box>
          )}
          <Box component="span" sx={{ color: ui.muted, fontWeight: 600 }}>
            {text.estimated}
          </Box>
        </>
      );
    }
    if (drawingKind === 'path' && preview && preview.length >= 1) {
      return (
        <>
          <span>{m(preview.length)}</span>
          {preview.climb !== undefined && <span>{text.climb(Math.round(preview.climb))}</span>}
        </>
      );
    }
    return undefined;
  })();

  const chips: { text: Text; tone: 'warn' | 'ok' | 'info' }[] = [];
  if (result && anchors && !moving) {
    if (result.length < 5 || result.length > 3000) chips.push({ text: text.lengthRange, tone: 'warn' });
    chips.push(result.throughTerrain ? { text: text.throughTerrain, tone: 'warn' } : { text: text.clear, tone: 'ok' });
    if (edit.enteredLength && Math.abs(result.length - edit.enteredLength) / edit.enteredLength > LENGTH_OFF_RATIO) {
      chips.push({ text: text.farFromEntered(Math.round(edit.enteredLength)), tone: 'warn' });
    }
    if (result.resolution > COARSE_TERRAIN_M) chips.push({ text: text.coarse(Math.round(result.resolution)), tone: 'info' });
    result.higherGround?.forEach((h, i) => {
      if (h) chips.push({ text: text.higherGround(Math.round(h.distance), i ? 'B' : 'A', Math.round(h.gain)), tone: 'ok' });
    });
    const was = lineOf(ghost);
    if (was?.coords.length === 2) {
      const before = distance(was.coords[0], was.coords[1]);
      if (Math.abs(before - result.length) > 1) chips.push({ text: text.lengthChange(Math.round(before), Math.round(result.length)), tone: 'info' });
    }
  }

  const canPlace = !(tool === 'line' && line && line.coords.length >= 2 && !activeFeature);
  const placeLabel = (() => {
    const kind = activeFeature?.kind ?? tool;
    if (kind === 'line') return text.placeAnchorHere(letter);
    if (kind === 'point') return text.placePointHere;
    if (!activeFeature) return text.startHere(kind);
    return kind === 'area' ? text.addCorner : text.addPoint;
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
          <IconButton aria-label={text.back} onClick={edit.onBack} sx={{ bgcolor: '#fff', boxShadow: shadow.float, '&:hover': { bgcolor: '#fff' } }}>
            <ArrowBackIcon fontSize="small" />
          </IconButton>
        )}
        <Box sx={{ flex: 1 }} />
        <IconButton
          aria-label={text.undo}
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
                {text.removePoint}
              </Button>
              {draft[selected.f]?.kind !== 'line' && draft[selected.f]?.kind !== 'point' && (
                <Button variant="outlined" color="error" onClick={deleteShape} sx={{ bgcolor: '#fff', boxShadow: shadow.float, '&:hover': { bgcolor: '#fff' } }}>
                  {text.deleteShape(draft[selected.f].kind)}
                </Button>
              )}
              {phone && (
                <Button variant="contained" onClick={() => setSelected(undefined)} sx={{ flex: 1, bgcolor: appColors.slackmapBlue }}>
                  {text.doneMoving}
                </Button>
              )}
            </>
          )}
          {!selected && canFinish && (
            <Button variant="outlined" onClick={finish} sx={{ bgcolor: '#fff', boxShadow: shadow.float, '&:hover': { bgcolor: '#fff' } }}>
              {activeFeature?.kind === 'area' ? text.closeArea : text.finishPath}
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
                  {text.move(name)}
                </Button>
              ))}
            </Stack>
          )}
        </Stack>
      </Stack>
    </>
  );
};
