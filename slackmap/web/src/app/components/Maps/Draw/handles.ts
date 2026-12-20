import type { DraftKind } from './draft';

// Each handle is drawn around its map position at 0,0.
export const STEM_PX = 26;
export const HEAD_PX = 22;
export const GHOST = '#8A939E';
export const HINT = '#42C842';

export const hasPin = (kind: DraftKind) => kind === 'line' || kind === 'point';

export const pinHtml = (color: string, letter: string, selected: boolean) => {
  const head = selected ? `background:${color};color:#fff;box-shadow:0 0 0 5px ${color}40` : `background:#fff;color:${color}`;
  return (
    `<div style="position:absolute;left:-8px;top:-3px;width:16px;height:6px;border-radius:50%;background:${color};opacity:.35"></div>` +
    `<div style="position:absolute;left:-1px;top:-${STEM_PX}px;width:2px;height:${STEM_PX}px;background:${color}"></div>` +
    `<div style="position:absolute;left:-${HEAD_PX / 2}px;top:-${STEM_PX + HEAD_PX - 2}px;width:${HEAD_PX}px;height:${HEAD_PX}px;box-sizing:border-box;` +
    `border-radius:50%;border:2.5px solid ${color};${head};display:grid;place-items:center;font:800 11px/1 system-ui,sans-serif;` +
    `box-shadow:0 1px 3px rgba(10,25,45,.3)">${letter || `<span style="width:6px;height:6px;border-radius:50%;background:currentColor"></span>`}</div>`
  );
};

export const dotHtml = (color: string, size: number, fill: string, opacity = 1) =>
  `<div style="position:absolute;left:-${size / 2}px;top:-${size / 2}px;width:${size}px;height:${size}px;box-sizing:border-box;border-radius:50%;` +
  `background:${fill};border:2.5px solid ${color};opacity:${opacity};box-shadow:0 1px 3px rgba(10,25,45,.3)"></div>`;

export const vertexHtml = (kind: DraftKind, color: string, v: number, selected: boolean) =>
  hasPin(kind) ? pinHtml(color, kind === 'line' ? (v === 0 ? 'A' : 'B') : '', selected) : selected ? dotHtml(color, 16, color) : dotHtml(color, 12, '#fff');

export const midpointHtml = (color: string) => dotHtml(color, 9, '#fff', 0.75);
export const hintHtml = () => dotHtml('#fff', 12, HINT);
