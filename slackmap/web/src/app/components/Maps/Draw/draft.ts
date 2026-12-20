import type { Feature, Position } from 'geojson';

// The stored data stays positions on the map; 3D only sets them on the terrain.
export type DraftKind = 'line' | 'point' | 'path' | 'area';
// An area's ring is kept open: the closing position is added only in GeoJSON.
export type DraftFeature = { kind: DraftKind; coords: Position[]; source?: Feature };
export type Draft = {
  features: DraftFeature[];
  // The saved geometry while editing, drawn faintly behind.
  ghost: DraftFeature[];
  color: string;
  // The feature still being drawn: it gets the rubber band to the cursor.
  active?: number;
  selected?: { f: number; v: number };
  // Higher ground near an anchor.
  hints: Position[];
  locked: boolean;
};

// Live numbers from the map in view while a point moves; heights only where there is terrain.
export type DraftPreview = { length: number; heightDiff?: number; maxHeight?: number; climb?: number };

export type LineEstimate = {
  length: number;
  heightDiff: number;
  maxHeight: number;
  throughTerrain: boolean;
  resolution: number;
  higherGround?: ({ lon: number; lat: number; distance: number; gain: number } | null)[];
};

export type DrawSurface = {
  setDraft: (draft?: Draft) => void;
  centreLonLat: () => Position | null;
  centreOn: (p: Position) => void;
};

export type DrawHandlers = {
  place: (p: Position) => void;
  vertex: (f: number, v: number) => void;
  // `select`: the vertex to select in the changed features, such as one just inserted.
  change: (features: DraftFeature[], final: boolean, select?: { f: number; v: number }) => void;
  preview: (p?: DraftPreview) => void;
};

export const minCoords = (kind: DraftKind) => (kind === 'area' ? 3 : kind === 'point' ? 1 : 2);
export const isComplete = (f: DraftFeature) => f.coords.length >= minCoords(f.kind);
export const isDrawable = (f: Feature) => ['Point', 'LineString', 'Polygon'].includes(f.geometry?.type ?? '');

// A LineString is a slackline on the line pages and a path everywhere else.
export const draftOf = (features: Feature[], lineString: 'line' | 'path'): DraftFeature[] =>
  features.flatMap((f): DraftFeature[] => {
    const g = f.geometry;
    if (g?.type === 'Point') return [{ kind: 'point', coords: [g.coordinates], source: f }];
    if (g?.type === 'LineString') {
      const c = g.coordinates;
      return [{ kind: lineString, coords: lineString === 'line' && c.length > 2 ? [c[0], c[c.length - 1]] : c, source: f }];
    }
    if (g?.type === 'Polygon') {
      const ring = g.coordinates[0] ?? [];
      const open = ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? ring.slice(0, -1) : ring;
      return [{ kind: 'area', coords: open, source: f }];
    }
    return [];
  });

export const newFeatureId = () => Math.random().toString(36).slice(2, 12);

export const featuresOf = (draft: DraftFeature[]): Feature[] =>
  draft.filter(isComplete).map((d) => ({
    ...(d.source ?? { type: 'Feature', properties: {} }),
    id: d.source?.id ?? newFeatureId(),
    geometry:
      d.kind === 'point'
        ? { type: 'Point', coordinates: d.coords[0] }
        : d.kind === 'area'
          ? { type: 'Polygon', coordinates: [[...d.coords, d.coords[0]]] }
          : { type: 'LineString', coordinates: d.coords },
  }));
