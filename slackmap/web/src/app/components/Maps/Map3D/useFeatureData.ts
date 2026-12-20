import { useEffect, useState } from 'react';

import type { FeatureCollection, LineString } from 'geojson';

import { geoJsonURL } from 'app/api/constants';
import { useMapDataVersion, versionedUrl } from 'app/api/geojson-data';
import { ensureSession, showSessionFailure, useSessionReady, withSession } from 'app/session';

import type { FeatureData } from './engine/features';

const fetchGeoJson = async (url: string): Promise<FeatureCollection> => {
  await ensureSession();
  let response = await fetch(withSession(url), { credentials: 'include' });
  if (response.status === 403) {
    await ensureSession(true);
    response = await fetch(withSession(url), { credentials: 'include' });
    if (response.status === 403) showSessionFailure();
  }
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.json();
};

const toFeatureData = (lines: FeatureCollection, spots: FeatureCollection, guides: FeatureCollection): FeatureData => ({
  lines: lines.features.flatMap((f) => {
    const c = (f.geometry as LineString)?.coordinates;
    if (f.geometry?.type !== 'LineString' || !c || c.length < 2) return [];
    const p = f.properties ?? {};
    return [{ id: p.id, a: c[0], b: c[c.length - 1], label: p.l, lineType: p.lt, activeUntil: p.au }];
  }),
  spots: spots.features.filter((f) => f.geometry).map((f) => ({ id: f.properties?.id, geometry: f.geometry, spotTypes: f.properties?.st, activeUntil: f.properties?.au })),
  guides: guides.features.filter((f) => f.geometry).map((f) => ({ id: f.properties?.id, geometry: f.geometry })),
});

export const useFeatureData = () => {
  const sessionReady = useSessionReady();
  const version = useMapDataVersion('features');
  const [data, setData] = useState<FeatureData>();

  useEffect(() => {
    if (!sessionReady) return;
    let cancelled = false;
    Promise.all([geoJsonURL.lines, geoJsonURL.spots, geoJsonURL.guides].map((u) => fetchGeoJson(versionedUrl(u, version))))
      .then(([lines, spots, guides]) => !cancelled && setData(toFeatureData(lines, spots, guides)))
      .catch((error) => console.warn('3D map data not loaded', error));
    return () => {
      cancelled = true;
    };
  }, [sessionReady, version]);

  return data;
};
