import { terrainBaseUrl } from 'app/api/constants';

import type { MeasureResult } from './measureOnGrid';

export type { MeasureResult };

let worker: Worker | undefined;
let seq = 0;
const pending = new Map<number, { resolve: (r: MeasureResult) => void; reject: (e: Error) => void }>();

const getWorker = () => {
  if (worker) return worker;
  worker = new Worker(new URL('../engine/terrain.worker.ts', import.meta.url), { type: 'module' });
  worker.postMessage({ type: 'init', baseUrl: terrainBaseUrl });
  worker.onmessage = ({ data }) => {
    const p = pending.get(data.id);
    if (!p) return;
    pending.delete(data.id);
    if (data.ok) p.resolve(data.estimate);
    else p.reject(new Error(data.err));
  };
  return worker;
};

export const measureLine = (anchors: number[][]) =>
  new Promise<MeasureResult>((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ type: 'measure', id, anchors });
  });
