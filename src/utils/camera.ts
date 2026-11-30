import { WORLD_W, WORLD_H } from '../data/nodes';

export interface Camera {
  x: number;
  y: number;
  scale: number;
}

export interface Size {
  w: number;
  h: number;
}

/** Phones in either orientation. Must match the compact media query in index.css. */
export const COMPACT_QUERY = '(max-width: 720px), (max-height: 500px)';

/** Place sheet at the bottom, not at the side. Must match the media query in index.css. */
export const BOTTOM_SHEET_QUERY =
  '(max-width: 720px) and (orientation: portrait), (max-width: 720px) and (min-height: 501px)';

/** Smallest on-screen size of one landmark CSS px on phones (14.4px label -> about 11px) */
const COMPACT_UNIT = 0.78;

export function iconScaleFor(scale: number, compact: boolean): number {
  const base = Math.max(0.84, Math.min(1.42, 0.9 / Math.pow(scale, 0.24)));
  return compact ? Math.max(base, COMPACT_UNIT / scale) : base;
}

export function minScaleFor({ w, h }: Size, compact: boolean): number {
  const fit = Math.min((w - 16) / WORLD_W, (h - 100) / WORLD_H);
  return Math.max(0.12, Math.min(0.32, fit * (compact ? 1 : 0.88)));
}

export function maxScaleFor(compact: boolean): number {
  return compact ? 1.6 : 2.2;
}

/** Keeps part of the map on screen, so it cannot be dragged out of view. */
export function clampCamera(cam: Camera, { w, h }: Size): Camera {
  const limit = (pos: number, view: number, world: number, slack: number) => {
    const a = view - world - slack;
    const b = slack;
    return Math.max(Math.min(a, b), Math.min(Math.max(a, b), pos));
  };
  return {
    scale: cam.scale,
    // Enough room to show a route beside the side sheet
    x: limit(cam.x, w, WORLD_W * cam.scale, Math.max(w * 0.5, Math.min(460, w - 150))),
    y: limit(cam.y, h, WORLD_H * cam.scale, h * 0.5),
  };
}

/** Changes the scale while keeping the world point under (px, py) in place. */
export function zoomAt(cam: Camera, scale: number, px: number, py: number): Camera {
  const ratio = scale / cam.scale;
  return { scale, x: px - (px - cam.x) * ratio, y: py - (py - cam.y) * ratio };
}

export function homeCamera(size: Size, compact: boolean): Camera {
  const { w, h } = size;
  if (compact) {
    // Fitting all of the wide map makes it unreadable on a phone. Start on the
    // western half (Kundapura to Kasaragod, coast to Puttur), around Perne.
    const left = 130;
    const tall = 1640;
    const scale = Math.max(0.34, Math.min(0.5, w / 990, (h - 100) / tall));
    const centerY = (h - 60) / scale >= tall ? 875 : 1250;
    const spare = w - WORLD_W * scale;
    const x = spare > 0 ? spare / 2 : -left * scale;
    return clampCamera({ scale, x, y: (h + 40) / 2 - centerY * scale }, size);
  }
  const raw = Math.min((w - 56) / WORLD_W, (h - 72) / WORLD_H, 1);
  const scale = Math.max(0.13, raw);
  return { scale, x: (w - WORLD_W * scale) / 2, y: (h - WORLD_H * scale) / 2 + 12 };
}
