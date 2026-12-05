/**
 * `objects@1`: a tool as a friendly flat object, in-house.
 *
 * Same "sticker token" style as `people@1` and `buildings@1`: flat geometric parts with a
 * white die-cut contour, on a plate in the owner group's colour, shaped as a rounded square
 * so a tool never reads as a person (a circle) or a group (an arch).
 *
 * Identity: the object (wrench, gear, magnifier, pen, book, chart, chat, globe, database,
 * clock, envelope, bulb), its body colour, its tilt, and from detail 2 a small tag (dot,
 * star, heart). The identity tools can let the tool's kind choose the object.
 *
 * Inputs: `identity` (a code from the builder; missing channels are drawn from the key),
 * `group` (the owner group's colour name, `none`, or any other name, hashed onto the palette).
 *
 * Frozen: this module's output for given inputs and params never changes.
 */
import { hash32 } from '../../hash.js';
import { candidate, parseCode } from '../../identity/index.js';
import { svgImage } from '../../svg.js';
import type { GeneratorModule } from '../../types.js';
import { INK, NEUTRAL_PLATE, PLATE_EDGE, WHITE, GLASS, circle, path, pickOf, rect, stickerize } from '../_shared/sticker.js';
import { BODIES, GROUPS, OBJECTS, OBJECTS_CHANNELS, TAGS, TILTS, meta, type Body, type ObjectName, type ObjectsParams } from './meta.js';

export { OBJECTS_KIND, objectFor } from './kind.js';
export type { ObjectsParams };
/** The channel table, for `sigilsmith/identity` (`assign`, `setReport`, `capacity`). */
export { BODIES, GROUPS, OBJECTS, OBJECTS_CHANNELS, OBJECT_WORDS, TAGS, TILTS } from './meta.js';

type Group = keyof typeof GROUPS;
/** Each body colour with OKLCH L − 0.12, for second parts and shading (precomputed). */
const SHADE: Record<Body, string> = { tomato: '#bd230d', amber: '#cb8c07', sky: '#2383c0', plum: '#571a69', snow: '#b3b7c1', ink: '#525463' };
const METAL = '#9AA3B2';
const WOOD = '#F0D2A8';
const PAPER = '#FFFFFF';
const STAR = '#FFD23F';
const HEART = '#FF5C8A';
const HALO = 4.4;
const TILT_DEG = { upright: 0, left: -20, right: 20 } as const;
const SQUARE = 'M14,2 H50 A12,12 0 0 1 62,14 V50 A12,12 0 0 1 50,62 H14 A12,12 0 0 1 2,50 V14 A12,12 0 0 1 14,2 Z';

const GROUP_NAMES = Object.keys(GROUPS) as Group[];
/** Identity channels only: they come first in the table and draw in its order (see meta). */
const IDENTITY_CHANNELS = OBJECTS_CHANNELS.filter((c) => c.role === 'identity');
function groupOf(name: string): Group | undefined {
  if (Object.prototype.hasOwnProperty.call(GROUPS, name)) return name as Group;
  if (!name || name === 'none' || name === 'all') return undefined;
  return GROUP_NAMES[hash32(`group\u0000${name}`) % GROUP_NAMES.length]!;
}

const line = (d: string, stroke: string, w: number) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** One object, frontal, about 36 units across, centred on (32, 32). */
function draw(o: ObjectName, body: string, shade: string, tier: number): string {
  const fine = tier >= 2;
  switch (o) {
    case 'wrench':
      return `<g transform="rotate(45 32 32)">${rect(28.5, 26, 7, 27, body, 3.5)}${path('M28.5,11.71 A9,9 0 1 0 35.5,11.71 V19 H28.5 Z', body)}${fine ? rect(32, 28, 3.5, 23, shade, 1.75) + circle(32, 48.5, 1.6, INK) : ''}</g>`;
    case 'gear': {
      // A large gear meshed with a small one: never symmetric, so a tilt shows.
      let s = '';
      for (let k = 0; k < 6; k++) s += `<rect x="44" y="8.5" width="4" height="4.5" rx="0.8" fill="${shade}" transform="rotate(${k * 60} 46 18)"/>`;
      s += circle(46, 18, 6.5, shade) + circle(46, 18, 2.2, WHITE);
      for (let k = 0; k < 8; k++) s += `<rect x="25" y="20" width="6" height="6.5" rx="1.2" fill="${body}" transform="rotate(${k * 45} 28 36)"/>`;
      return s + circle(28, 36, 11.5, body) + circle(28, 36, 5, shade) + circle(28, 36, 2.2, WHITE);
    }
    case 'magnifier':
      return `<rect x="36.5" y="31" width="7" height="18" rx="3.5" fill="${shade}" transform="rotate(-45 40 40)"/>` + circle(28, 28, 12, body) + circle(28, 28, 8, GLASS) + (fine ? line('M22.5,25 A6,6 0 0 1 26,21.5', WHITE, 1.6) : '');
    case 'pen':
      return `<g transform="rotate(45 32 32)">${rect(27, 9, 10, 6, shade, 2)}${rect(27, 13, 10, 29, body, 1)}${path('M27,42 H37 L32,53 Z', WOOD)}${path('M30.2,49 H33.8 L32,53 Z', INK)}${fine ? rect(30.8, 15, 2.4, 26, shade, 1) : ''}</g>`;
    case 'book':
      return rect(20, 44, 27, 7, PAPER, 1.5) + (fine ? line('M23,47.5 H44', '#D8DDE6', 1) : '') + rect(17, 13, 30, 34, body, 3) + rect(17, 13, 7, 34, shade, 2.5) + (fine ? rect(29, 20, 13, 6, WHITE, 1.5) : '');
    case 'chart':
      return rect(16, 32, 8, 18, body, 2) + rect(28, 23, 8, 27, shade, 2) + rect(40, 14, 8, 36, body, 2) + rect(13, 49, 38, 3.5, INK, 1.75) + (fine ? line('M17,26 L29,17 L37,20 L47,9', INK, 1.6) : '');
    case 'chat':
      return path('M22,40 L18,51 L32,41 Z', body) + rect(12, 14, 40, 28, body, 10) + circle(23, 28, 2.8, WHITE) + circle(32, 28, 2.8, WHITE) + circle(41, 28, 2.8, WHITE) + (fine ? path('M12,36 A10,10 0 0 0 22,42 H42 A10,10 0 0 0 52,32 V36 A10,10 0 0 1 42,42 H22 A10,10 0 0 1 12,32 Z', shade) : '');
    case 'globe':
      // A desk globe: the stand's half ring and foot make it asymmetric.
      return rect(23, 49, 18, 4.5, shade, 2.25) + line('M32,44 V50', shade, 3) + line('M18.5,22 A15.5,15.5 0 0 0 40,42.5', shade, 2.6) + circle(32, 28, 14, body) + (fine ? path('M24,18.5 C28,20 26.5,24 29.5,26 C32.5,28 30,32 26,32.5 C22.5,33 20.5,29 19.5,26 C19.5,22.5 21.5,19 24,18.5 Z M37,31 C40.5,29.5 43.5,31 43.5,34.5 C42,38.5 38,40 36.5,37.5 C35.5,35 35.5,32.5 37,31 Z', shade) : '') + `<ellipse cx="32" cy="28" rx="6" ry="14" fill="none" stroke="${WHITE}" stroke-width="1.8"/>` + line('M18,28 H46', WHITE, 1.8);
    case 'database':
      return rect(17, 18, 30, 29, body) + `<ellipse cx="32" cy="47" rx="15" ry="5.5" fill="${body}"/><ellipse cx="32" cy="18" rx="15" ry="5.5" fill="${shade}"/>` + line('M17,28 A15,5.5 0 0 0 47,28', WHITE, 1.8) + line('M17,37.5 A15,5.5 0 0 0 47,37.5', WHITE, 1.8);
    case 'clock':
      return circle(21, 17, 5, shade) + circle(43, 17, 5, shade) + line('M22,46 L18.5,51.5 M42,46 L45.5,51.5', shade, 3) + circle(32, 33, 17, body) + circle(32, 33, 12.5, PAPER) + line('M32,33 V24.5 M32,33 H39', INK, 2.6) + (fine ? circle(32, 33, 1.6, INK) : '');
    case 'envelope':
      return rect(12, 18, 40, 28, body, 3.5) + line('M14,20.5 L32,34 L50,20.5', shade, 3) + (fine ? line('M14,44 L26,32 M50,44 L38,32', shade, 1.8) : '');
    case 'bulb':
      return circle(32, 26, 13, body) + path('M25.5,33 H38.5 L37,41 H27 Z', body) + rect(26.5, 40, 11, 9, METAL, 2) + rect(29, 48, 6, 3.5, shade, 1.5) + (fine ? line('M27,43 H37 M27,46 H37', '#7C8596', 1.2) + line('M26,22 A7,7 0 0 1 30,17.5', WHITE, 1.8) : '');
  }
}

function tagOf(tag: (typeof TAGS)[number]): string {
  if (tag === 'heart') return path('M51,21 C44,16 42.5,12.5 44.5,9.5 C46.5,6.8 50,7.5 51,10 C52,7.5 55.5,6.8 57.5,9.5 C59.5,12.5 58,16 51,21 Z', WHITE) + path('M51,18.3 C46,14.6 45,12.3 46.3,10.4 C47.6,8.6 50,9.2 51,11.6 C52,9.2 54.4,8.6 55.7,10.4 C57,12.3 56,14.6 51,18.3 Z', HEART);
  if (tag === 'dot') return circle(51, 13, 6, WHITE) + circle(51, 13, 4, INK);
  if (tag === 'star') return path('M51,5.5 L53.2,10.6 L58.6,11 L54.5,14.6 L55.7,20 L51,17.2 L46.3,20 L47.5,14.6 L43.4,11 L48.8,10.6 Z', WHITE) + path('M51,8 L52.5,11.8 L56.4,12 L53.4,14.6 L54.3,18.4 L51,16.4 L47.7,18.4 L48.6,14.6 L45.6,12 L49.5,11.8 Z', STAR);
  return '';
}

const objects: GeneratorModule<ObjectsParams> = {
  ...meta,
  render({ fields, seed, params }) {
    const tier = params.detail === 3 ? 3 : params.detail === 2 ? 2 : 1;
    const drawnId = candidate(fields.key ?? seed, 0, IDENTITY_CHANNELS);
    const code = parseCode(fields.identity);
    const get = (k: string) => (typeof code[k] === 'string' ? code[k] : drawnId[k]);
    const object = pickOf(OBJECTS, get('object'), 'wrench');
    const bodyKey = pickOf(Object.keys(BODIES) as Body[], get('body'), 'sky');
    const tilt = pickOf(TILTS, get('tilt'), 'upright');
    const tag = pickOf(TAGS, get('tag'), 'none');
    const group = groupOf((fields.group ?? '').trim());
    const plateKey = group ?? (params.emptyPlate === 'neutral' ? 'neutral' : undefined);

    let fig = draw(object, BODIES[bodyKey], SHADE[bodyKey], tier);
    if (TILT_DEG[tilt]) fig = `<g transform="rotate(${TILT_DEG[tilt]} 32 34)">${fig}</g>`;

    let out = '';
    if (tier >= 2 && plateKey) out += `<path d="${SQUARE}" transform="translate(0.8 1.4)" fill="${INK}" opacity=".18"/>`;
    if (plateKey) {
      const fill = plateKey === 'neutral' ? NEUTRAL_PLATE : GROUPS[plateKey];
      out += `<path d="${SQUARE}" fill="none" stroke="${WHITE}" stroke-width="2.8"/><path d="${SQUARE}" fill="${fill}" stroke="${PLATE_EDGE[plateKey]}" stroke-width="1.2"/>`;
    }
    out += stickerize(fig, tier === 3 ? 5.2 : HALO);
    if (tier >= 2) out += tagOf(tag);
    return svgImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${out}</svg>`);
  },
};

export default objects;
