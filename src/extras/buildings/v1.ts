/**
 * `buildings@1`: a group (a team, a department) as a friendly cartoon building, in-house.
 *
 * Same "sticker token" style as `people@1`: flat geometric parts with a white die-cut
 * contour, on a plate in the group's colour, shaped as an arch so a building never reads as
 * a person (a circle) or a tool (a rounded square). The top element (roof, awning,
 * parapet, crown) and the entrance canopy are a shade of the group colour, so a building
 * matches its members' plates without merging into its own.
 *
 * Meaning: the member count sets the size class (house, shop, office, tower; thresholds are
 * params) and, for offices and towers, the floors. Identity within a class: wall colour,
 * roof style, width and one extra (flag, tree, street lamp). From detail 2 a sign shows the
 * name (4 letters at detail 2, up to 10 at detail 3) where the building leaves room.
 *
 * Inputs: `identity` (a code from the builder; missing channels are drawn from the key),
 * `group` (a group colour name, `none`, or any other name, hashed onto the palette),
 * `members` (a count, or the member list), `name` (the sign).
 *
 * Frozen: this module's output for given inputs and params never changes.
 */
import { hash32 } from '../../hash.js';
import { candidate, parseCode } from '../../identity/index.js';
import { svgImage } from '../../svg.js';
import type { GeneratorModule } from '../../types.js';
import { BUILDINGS_CHANNELS, CLASSES, EXTRAS, GROUPS, ROOFS, WALLS, WIDTHS, meta, type BuildingClass, type BuildingsParams, type Roof, type Wall } from './meta.js';

export { BUILDINGS_KIND } from './kind.js';
export type { BuildingsParams };
/** The channel table, for `sigilsmith/identity` (`assign`, `setReport`, `capacity`). */
export { BUILDINGS_CHANNELS, CLASSES, EXTRAS, GROUPS, ROOFS, WALLS, WIDTHS } from './meta.js';

type Group = keyof typeof GROUPS;
const WHITE = '#FFFFFF';
const INK = '#2A2433';
const NEUTRAL_PLATE = '#E6E9EF';
const GLASS = '#CFE3EC';
const DOOR = '#6B4A3A';
const LEAF = '#5E9E6E';
const TRUNK = '#8A5A3B';
const LAMP = '#F2C94C';
const POLE = '#3C4558';
const HALO = 4.4;
/** Roof and canopy: each group colour with OKLCH L − 0.12 (precomputed: no colour maths in the output). */
const ROOF: Record<Group | 'neutral', string> = { blue: '#3111bc', gold: '#b78200', green: '#006d36', pink: '#cd2e96', yellow: '#d5b800', purple: '#430264', neutral: '#6E7788' };
/** Plate edge and ground: each plate colour with OKLCH L − 0.2. */
const EDGE: Record<Group | 'neutral', string> = { blue: '#25009b', gold: '#9c6a00', green: '#005422', pink: '#ae107c', yellow: '#ba9f00', purple: '#2d004a', neutral: '#a6a9ae' };
/** Wall shade (OKLCH L − 0.08), for chimneys, side faces and top boards. */
const WALL_SHADE: Record<Wall, string> = { cream: '#d6ccb7', sand: '#c3ad85', stone: '#a9a49b', brick: '#915847', slate: '#6f7e90', sage: '#909c7d' };
/** Sign text on light roof shades is ink; on the others, white. */
const DARK_TEXT = new Set(['gold', 'yellow']);
const WIDTH_SCALE = { narrow: 0.86, medium: 1, wide: 1.12 } as const;
const ARCH = 'M2,58 V28 A30,26 0 0 1 62,28 V58 A4,4 0 0 1 58,62 H6 A4,4 0 0 1 2,58 Z';
const FONT = "'Fredoka','Nunito','Arial Rounded MT Bold',system-ui,sans-serif";

const rect = (x: number, y: number, w: number, h: number, fill: string, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const path = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
const circle = (cx: number, cy: number, r: number, fill: string) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
/** Round to 2 decimals for coordinates computed from inputs, so output never depends on float printing. */
const r2 = (x: number) => Math.round(x * 100) / 100;
/** Characters XML forbids, and UTF-16 halves without their pair (a cut emoji), never reach the markup. */
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uFFFE\uFFFF]/g, '').replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/**
 * The sign text: the whole name when it fits; else whole words that fit (detail 3) or the
 * initials (detail 2, several words); else the first letters.
 */
export function signText(name: string, max: number): string {
  const n = name.toUpperCase().replace(/\s+/g, ' ').trim();
  const chars = (x: string) => Array.from(x);
  if (chars(n).length <= max) return n;
  const words = n.split(' ');
  if (max <= 4 && words.length > 1) return chars(words.map((w) => chars(w)[0]).join('')).slice(0, max).join('');
  let out = '';
  for (const w of words) {
    const next = out ? `${out} ${w}` : w;
    if (chars(next).length > max) break;
    out = next;
  }
  return out || chars(n).slice(0, max).join('');
}
const pickOf = <T extends string>(list: readonly T[], v: unknown, fallback: T): T => (typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : fallback);

const GROUP_NAMES = Object.keys(GROUPS) as Group[];
/** Identity channels only: they come first in the table and draw in its order (see meta). */
const IDENTITY_CHANNELS = BUILDINGS_CHANNELS.filter((c) => c.role === 'identity');
function groupOf(name: string): Group | undefined {
  if (Object.prototype.hasOwnProperty.call(GROUPS, name)) return name as Group;
  if (!name || name === 'none' || name === 'all') return undefined;
  return GROUP_NAMES[hash32(`group\u0000${name}`) % GROUP_NAMES.length]!;
}

/** A count, a JSON list (how an array field arrives) or a comma-separated list. */
export function memberCount(raw: string | undefined): number {
  const v = (raw ?? '').trim();
  if (!v) return 1;
  if (/^[-+]?\d+(\.\d+)?(e[-+]?\d+)?$/i.test(v)) return Math.max(1, Math.floor(Number(v)));
  if (v.startsWith('[')) {
    try {
      const a: unknown = JSON.parse(v);
      if (Array.isArray(a)) return a.length;
    } catch {
      /* not JSON: counted as a list below */
    }
  }
  return v.split(',').filter((x) => x.trim()).length;
}

export function sizeClass(members: number, params: Pick<BuildingsParams, 'shopFrom' | 'officeFrom' | 'towerFrom'>): { cls: BuildingClass; floors: number } {
  // Thresholds out of order are read in order: a class never skips a smaller one.
  const officeFrom = Math.max(params.officeFrom, params.shopFrom);
  const p = { shopFrom: params.shopFrom, officeFrom, towerFrom: Math.max(params.towerFrom, officeFrom) };
  if (members >= p.towerFrom) return { cls: 'tower', floors: Math.min(9, 5 + Math.floor((members - p.towerFrom) / 10)) };
  if (members >= p.officeFrom) return { cls: 'office', floors: Math.min(4, 2 + Math.floor(((members - p.officeFrom) * 3) / Math.max(1, p.towerFrom - p.officeFrom))) };
  if (members >= p.shopFrom) return { cls: 'shop', floors: 1 };
  return { cls: 'house', floors: 1 };
}

interface Drawn {
  body: string;
  /** Where a flag pole stands (the top of the building, left). */
  flag: [number, number];
  /** Sign: a hanging board above the building, or text on the top band, or none. */
  sign?: { x: number; y: number; w: number; h: number; board: boolean };
}

function windowsRow(tier: number, x0: number, y: number, w: number, h: number, n: number, gap: number): string {
  if (tier === 1) return rect(x0, y, n * w + (n - 1) * gap, h, GLASS, 1);
  let s = '';
  for (let i = 0; i < n; i++) s += rect(r2(x0 + i * (w + gap)), y, w, h, GLASS, 1);
  return s;
}

function house(roof: Roof, wall: string, ws: string, top: string, tier: number): Drawn {
  let s = '';
  let flag: [number, number];
  if (roof === 'classic') {
    s += rect(38.5, 25, 5.5, 12, ws) + rect(17, 39, 30, 21, wall) + path('M11.5,41.5 L32,22.5 L52.5,41.5 Z', top);
    flag = [16, 37];
  } else if (roof === 'modern') {
    s += rect(39, 26, 5, 8, ws) + rect(17, 35, 30, 25, wall) + rect(14, 31.5, 36, 5, top, 1.5);
    flag = [16, 31.5];
  } else {
    s += rect(17, 39, 30, 21, wall) + path('M12,41.5 L21,26 L43,26 L52,41.5 Z', top) + circle(32, 34, 3.2, GLASS);
    flag = [21, 26];
  }
  s += path('M28.5,60 V52.5 A3.5,3.5 0 0 1 35.5,52.5 V60 Z', DOOR) + rect(26.5, 49, 11, 2, top, 1);
  s += windowsRow(Math.max(tier, 2), 20.5, 45.5, 6, 6, 1, 0) + windowsRow(Math.max(tier, 2), 37.5, 45.5, 6, 6, 1, 0);
  return { body: s, flag, sign: { x: 15, y: 5, w: 34, h: 10, board: true } };
}

function shop(roof: Roof, wall: string, ws: string, top: string, tier: number): Drawn {
  let s = rect(9, 35, 46, 25, wall);
  let flag: [number, number] = [10, 30];
  if (roof === 'fancy') {
    s += path('M9,35.5 V26 H20 V22 H44 V26 H55 V35.5 Z', top) + rect(7, 36, 50, 4, top, 1.5);
    flag = [10, 26];
  } else {
    s += rect(7, 30, 50, 6, ws, 2);
    if (roof === 'classic') {
      s += path('M8,36 H56 L57.5,44 H6.5 Z', top);
      if (tier >= 2) for (let i = 1; i < 6; i += 2) s += `<path d="M${8 + i * 8},36 H${16 + i * 8} L${r2(16.25 + i * 8 + (i - 2.5) * 0.25)},44 H${r2(8.25 + i * 8 + (i - 2.5) * 0.25)} Z" fill="${WHITE}" opacity=".85"/>`;
      for (let i = 0; i < 6; i++) s += path(`M${r2(6.5 + i * 8.5)},44 a4.25,3.4 0 0 0 8.5,0 Z`, tier >= 2 && i % 2 ? WHITE : top);
    } else {
      s += path('M8,36 H56 L58,43 H6 Z', top);
      if (tier >= 2) s += rect(6, 43, 52, 1.6, ws);
    }
  }
  s += rect(12.5, 49, 24, 9.5, GLASS, 1.5) + rect(41, 48, 10, 12, DOOR, 1);
  return { body: s, flag, sign: roof === 'fancy' ? { x: 21, y: 23, w: 22, h: 6.5, board: false } : { x: 15, y: 6, w: 34, h: 10, board: true } };
}

function office(roof: Roof, wall: string, ws: string, top: string, tier: number, floors: number): Drawn {
  const T = 60 - 13 - floors * 8.5;
  let s = rect(12, T, 40, 60 - T, wall) + rect(12, T, 40, 2.5, ws);
  let sign: Drawn['sign'];
  if (roof === 'classic') {
    s += rect(10, T - 4.5, 44, 6, top, 2);
    sign = T - 4.5 >= 16 ? { x: 15, y: 3.5, w: 34, h: 10, board: true } : { x: 12, y: T - 4.5, w: 40, h: 6, board: false };
  } else if (roof === 'modern') {
    let d = `M12,${T}`;
    for (let i = 0; i < 4; i++) d += ` L${12 + i * 10},${T - 6} L${22 + i * 10},${T}`;
    s += path(`${d} Z`, top);
    sign = T - 6 >= 16 ? { x: 15, y: 3.5, w: 34, h: 10, board: true } : undefined;
  } else {
    s += rect(10, T - 3, 44, 4, top, 1.5) + circle(32, T - 6.5, 5, top);
    if (tier >= 2) s += circle(32, T - 6.5, 3.4, WHITE) + `<path d="M32,${T - 8.6} V${T - 6.5} H33.8" fill="none" stroke="${INK}" stroke-width="0.9" stroke-linecap="round"/>`;
    sign = undefined;
  }
  for (let f = 0; f < floors; f++) s += windowsRow(tier, 16, r2(T + 4 + f * 8.5), 7, 5.5, 3, 5.5);
  s += rect(16, 49, 7, 6, GLASS, 1) + rect(41, 49, 7, 6, GLASS, 1) + rect(27.5, 50, 9, 10, DOOR) + rect(25, 46.5, 14, 3.5, top, 1);
  return { body: s, flag: [13, roof === 'modern' ? T - 6 : T - 4.5], ...(sign ? { sign } : {}) };
}

function tower(roof: Roof, wall: string, ws: string, top: string, tier: number, floors: number): Drawn {
  let s = '';
  if (roof === 'classic') s += path('M31.2,1.5 L32.8,1.5 L34,8 L30,8 Z', top);
  if (roof === 'modern') s += `<path d="M32,8 V2.5" stroke="${POLE}" stroke-width="1.4"/>` + circle(32, 2.4, 1.6, top);
  s += rect(20, 14, 24, 46, wall) + rect(38.5, 14, 5.5, 46, ws);
  if (roof === 'fancy') s += path('M19,15 A13,11 0 0 1 45,15 Z', top) + circle(32, 3.4, 1.6, top);
  else s += rect(18, 7.5, 28, 8, top, 2);
  if (tier === 1) s += rect(23.5, 18.5, 6.5, 26, GLASS, 1.2) + rect(34, 18.5, 6.5, 26, GLASS, 1.2);
  else {
    const row = 26 / floors;
    for (let f = 0; f < floors; f++) s += rect(23.5, r2(18.5 + f * row), 6.5, r2(row * 0.68), GLASS, 1) + rect(34, r2(18.5 + f * row), 6.5, r2(row * 0.68), GLASS, 1);
  }
  s += rect(27.5, 51, 9, 9, DOOR) + rect(25, 47.5, 14, 3.5, top, 1);
  return { body: s, flag: [20.5, roof === 'fancy' ? 15 : 7.5], ...(roof === 'fancy' ? {} : { sign: { x: 18, y: 7.5, w: 28, h: 8, board: false } }) };
}

/** White die-cut contour: the figure once more beneath itself, every fill and stroke white, strokes widened. */
function stickerize(body: string, halo: number): string {
  const under = body
    .replace(/fill="(?!none)[^"]*"/g, `fill="${WHITE}"`)
    .replace(/stroke="[^"]*"/g, `stroke="${WHITE}"`)
    .replace(/stroke-width="[^"]*"/g, `stroke-width="${halo}"`)
    .replace(/ (fill-)?opacity="[^"]*"/g, '');
  return `<g stroke="${WHITE}" stroke-width="${halo}" stroke-linejoin="round" stroke-linecap="round">${under}</g>${body}`;
}

const buildings: GeneratorModule<BuildingsParams> = {
  ...meta,
  render({ fields, seed, params }) {
    const tier = params.detail === 3 ? 3 : params.detail === 2 ? 2 : 1;
    const drawnId = candidate(fields.key ?? seed, 0, IDENTITY_CHANNELS);
    const code = parseCode(fields.identity);
    const get = (k: string) => (typeof code[k] === 'string' ? code[k] : drawnId[k]);
    const roof = pickOf(ROOFS, get('roof'), 'classic');
    const wallKey = pickOf(Object.keys(WALLS) as Wall[], get('wall'), 'cream');
    const width = pickOf(WIDTHS, get('width'), 'medium');
    const extra = pickOf(EXTRAS, get('extra'), 'none');
    const group = groupOf((fields.group ?? '').trim());
    const plateKey = group ?? (params.emptyPlate === 'neutral' ? 'neutral' : undefined);
    const top = ROOF[group ?? 'neutral'];
    const { cls, floors } = sizeClass(memberCount(fields.members), params);
    const wall = WALLS[wallKey];
    const ws = WALL_SHADE[wallKey];

    const d = cls === 'house' ? house(roof, wall, ws, top, tier) : cls === 'shop' ? shop(roof, wall, ws, top, tier) : cls === 'office' ? office(roof, wall, ws, top, tier, floors) : tower(roof, wall, ws, top, tier, floors);
    const k = WIDTH_SCALE[width];
    const sx = (x: number) => r2(32 + (x - 32) * k);
    let fig = k === 1 ? d.body : `<g transform="translate(32 0) scale(${k} 1) translate(-32 0)">${d.body}</g>`;
    if (extra === 'flag') {
      // On the roof when there is room above it, else on a pole beside the door.
      const [fx, fy] = d.flag[1] - 9 >= 2 ? [sx(d.flag[0]), d.flag[1]] : [6.5, 42];
      if (fy === 42) fig += `<path d="M6.5,60 V42" stroke="${POLE}" stroke-width="1.2"/>`;
      fig += `<path d="M${fx},${fy} V${r2(fy - 9)}" stroke="${POLE}" stroke-width="1.2"/>` + path(`M${r2(fx + 0.6)},${r2(fy - 9)} L${r2(fx + 7)},${r2(fy - 7)} L${r2(fx + 0.6)},${r2(fy - 5)} Z`, top);
    } else if (extra === 'tree') fig += circle(12, 54.5, 4.8, LEAF) + circle(16.5, 56.5, 3.6, LEAF) + rect(11.3, 57, 1.4, 3, TRUNK);
    else if (extra === 'lamp') fig += rect(50.2, 46, 1.6, 14, POLE) + circle(51, 45, 2.4, LAMP);

    let out = '';
    if (tier >= 2) out += `<path d="${ARCH}" transform="translate(0.8 1.4)" fill="${INK}" opacity=".18"/>`;
    if (plateKey) {
      const fill = plateKey === 'neutral' ? NEUTRAL_PLATE : GROUPS[plateKey];
      out += `<path d="${ARCH}" fill="none" stroke="${WHITE}" stroke-width="2.8"/><path d="${ARCH}" fill="${fill}" stroke="${EDGE[plateKey]}" stroke-width="1.2"/>`;
      out += `<path d="M2.6,59 H61.4 V58 A3.4,3.4 0 0 1 58,61.4 H6 A3.4,3.4 0 0 1 2.6,58 Z" fill="${EDGE[plateKey]}"/>`;
    }
    out += stickerize(fig, tier === 3 ? 5.2 : HALO);

    const name = clean(fields.name ?? '').trim();
    if (tier >= 2 && name && d.sign) {
      const text = signText(name, tier === 3 ? 10 : 4);
      const s = d.sign;
      const x = sx(s.x);
      const w = r2(s.w * k);
      const ink = DARK_TEXT.has(group ?? '') ? INK : WHITE;
      if (s.board) out += `<path d="M${r2(x + 6)},${s.y + s.h} V${s.y + s.h + 3} M${r2(x + w - 6)},${s.y + s.h} V${s.y + s.h + 3}" stroke="${POLE}" stroke-width="1.2"/><rect x="${x}" y="${s.y}" width="${w}" height="${s.h}" rx="3" fill="${top}" stroke="${WHITE}" stroke-width="1.4"/>`;
      const size = r2(Math.min(s.h * 0.72, 7.5));
      const len = r2(Math.min(w - 4, Array.from(text).length * size * 0.72));
      out += `<text x="32" y="${r2(s.y + s.h / 2 + size * 0.36)}" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="${size}" fill="${ink}" textLength="${len}" lengthAdjust="spacingAndGlyphs">${esc(text)}</text>`;
    }
    return svgImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${out}</svg>`);
  },
};

export default buildings;
