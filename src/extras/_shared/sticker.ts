/**
 * Drawing helpers shared by the sticker-style illustrated generators (`buildings@1`,
 * `objects@1`): SVG primitives, the white die-cut contour, plate colours and text safety.
 *
 * Frozen: every generator that imports this module draws through it, so a change here is a
 * change to their released output (the golden files of each one enforce it). A new look is a
 * new helper, never an edit of one below.
 */
import type { Group } from './groups.js';

export const WHITE = '#FFFFFF';
export const INK = '#2A2433';
export const NEUTRAL_PLATE = '#E6E9EF';
export const GLASS = '#CFE3EC';
export const POLE = '#3C4558';
/** Plate edge and ground: each plate colour with OKLCH L − 0.2. */
export const PLATE_EDGE: Record<Group | 'neutral', string> = { blue: '#25009b', gold: '#9c6a00', green: '#005422', pink: '#ae107c', yellow: '#ba9f00', purple: '#2d004a', neutral: '#a6a9ae' };

export const rect = (x: number, y: number, w: number, h: number, fill: string, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
export const path = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
export const circle = (cx: number, cy: number, r: number, fill: string) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
/** Round to 2 decimals for coordinates computed from inputs, so output never depends on float printing. */
export const r2 = (x: number) => Math.round(x * 100) / 100;
/** Characters XML forbids, and UTF-16 halves without their pair (a cut emoji), never reach the markup. */
export const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uFFFE\uFFFF]/g, '').replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '');
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** `v` when it is one of `list`, else `fallback`. */
export const pickOf = <T extends string>(list: readonly T[], v: unknown, fallback: T): T => (typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : fallback);

/** White die-cut contour: the figure once more beneath itself, every fill and stroke white, strokes widened. */
export function stickerize(body: string, halo: number): string {
  const under = body
    .replace(/fill="(?!none)[^"]*"/g, `fill="${WHITE}"`)
    .replace(/stroke="[^"]*"/g, `stroke="${WHITE}"`)
    .replace(/stroke-width="[^"]*"/g, `stroke-width="${halo}"`)
    .replace(/ (fill-)?opacity="[^"]*"/g, '');
  return `<g stroke="${WHITE}" stroke-width="${halo}" stroke-linejoin="round" stroke-linecap="round">${under}</g>${body}`;
}
