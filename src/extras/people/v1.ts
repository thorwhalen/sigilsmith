/**
 * `people@1`: a friendly cartoon bust for a person-like item (an agent, a user), in-house.
 *
 * "Sticker token" style: geometric parts with flat fills and a white die-cut contour, in an
 * inner disc on a plate in the item's group colour, so a ring of group colour always shows
 * whatever the hair. Identity rides on the few features that read at 24 px (hair or
 * headwear silhouette, hair colour, top colour, beard, bold glasses, face shape); meaning
 * rides on the plate (primary group), arcs on the ring (other groups: 3 at detail 1, 5
 * above) and a role badge at the top left, never on the face. Dark skin tones get light
 * features (eye rims, cream glasses and mouth) so the face keeps its contrast.
 *
 * Inputs: `identity`, a code from the builder (`sigilsmith/identity` `assign`, written
 * with `formatCode`); any channel it leaves out is drawn from the key, so an item with no
 * code still gets a stable face. `group`: a group colour name (`blue`, `gold`, `green`,
 * `pink`, `yellow`, `purple`), `all` (involved in every group: a neutral plate with a ring
 * of arcs in every group colour) or `none`; any other value is hashed onto the palette (the
 * builder assigns colours so that does not happen). `also`: other groups, comma-separated.
 * `role`: `star`, `shield` or `diamond`.
 *
 * Frozen: this module's output for given inputs and params never changes.
 */
import { hash32 } from '../../hash.js';
import { candidate, parseCode } from '../../identity/index.js';
import { svgImage } from '../../svg.js';
import type { GeneratorModule } from '../../types.js';
import { ACCESSORIES, FACES, GROUPS, HAIRS, HAIR_COLOURS, PEOPLE_CHANNELS, ROLES, SKINS, TOPS, meta, type Face, type Group, type Hair, type PeopleParams, type Role } from './meta.js';

export { PEOPLE_KIND } from './kind.js';
export type { PeopleParams };
/** The channel table, for `sigilsmith/identity` (`assign`, `setReport`, `capacity`). */
export { PEOPLE_CHANNELS, ACCESSORIES, GROUPS, HAIRS, HAIR_COLOURS, TOPS, SKINS, FACES, ROLES } from './meta.js';

const INK = '#2A2433';
const WHITE = '#FFFFFF';
const NEUTRAL_PLATE = '#E6E9EF';
const HALO = 4.4;
/** Headwear takes a top colour, three steps from the item's own top, so the two never match. */
const HAT_STEP = 3;
/** Darker cuff for each top colour (OKLCH L − 0.07), precomputed so no runtime colour maths enters the output. */
const CUFF: Record<string, string> = { navy: '#0e1932', periwinkle: '#5f71a3', olive: '#695806', plum: '#57366b', chocolate: '#572a04', khaki: '#9d8247', cream: '#d7d9c4', sky: '#65a9bb' };
/** Mouth colour over a beard, per skin tone (OKLCH L + 0.12). */
const BEARD_MOUTH: Record<string, string> = { s1: '#fffaea', s2: '#ffebcf', s3: '#ffd1b0', s4: '#edb591', s5: '#d09a79', s6: '#ae7f63', s7: '#8c6651', s8: '#6a4f42' };

type Attrs = Record<string, string | number | undefined>;
type Shape = (a?: Attrs) => string;
const attrs = (a: Attrs) =>
  Object.entries(a)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => ` ${k}="${v}"`)
    .join('');
const P = (d: string): Shape => (a = {}) => `<path d="${d}"${attrs(a)}/>`;
const E = (cx: number, cy: number, rx: number, ry: number): Shape => (a = {}) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${attrs(a)}/>`;
const C = (cx: number, cy: number, r: number): Shape => (a = {}) => `<circle cx="${cx}" cy="${cy}" r="${r}"${attrs(a)}/>`;
const R = (x: number, y: number, w: number, h: number, rx = 0): Shape => (a = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"${attrs(a)}/>`;
const G = (...shapes: Shape[]): Shape => (a = {}) => shapes.map((s) => s(a)).join('');

// ---- geometry, 64-unit canvas
const FACE: Record<Face, Shape> = {
  oval: E(32, 29, 13, 14.5),
  round: E(32, 29.5, 14, 13.6),
  square: P('M19,23 C19,16 25,14.2 32,14.2 C39,14.2 45,16 45,23 L45,34 C45,40.5 39.5,43.6 32,43.6 C24.5,43.6 19,40.5 19,34 Z'),
};
interface HairParts {
  back?: Shape;
  overBody?: Shape;
  front?: Shape;
  /** Headwear: drawn in the hat colour, with a cuff in its shade. */
  hat?: Shape;
  cuff?: Shape;
  noEars?: boolean;
}
const HAIR: Record<Hair, HairParts> = {
  crop: { front: P('M17.5,30 C16,16 23,8.5 32,8.5 C41,8.5 48,16 46.5,30 C45.5,24 44,21 41.5,19.5 C36,21.5 27,21.5 22.5,19.5 C20,21 18.5,24 17.5,30 Z') },
  bob: {
    back: P('M14.5,42 L14.5,24 C14.5,12 22,7 32,7 C42,7 49.5,12 49.5,24 L49.5,42 C49.5,44 48,45 46,45 L18,45 C16,45 14.5,44 14.5,42 Z'),
    front: P('M16.5,34 C15.5,15 23,7.5 32,7.5 C41,7.5 48.5,15 47.5,34 L45.5,34 C45.5,27 45,23.5 44,22 L20,22 C19,23.5 18.5,27 18.5,34 Z'),
    noEars: true,
  },
  afro: {
    back: G(C(32, 15, 15), C(19, 17, 9.5), C(45, 17, 9.5), C(15.5, 27, 8), C(48.5, 27, 8), C(18, 36, 6.5), C(46, 36, 6.5), C(25, 8, 9), C(39, 8, 9)),
    front: P('M19,27 C19,19 25,16 32,16 C39,16 45,19 45,27 C42,22.5 38,21.5 32,21.5 C26,21.5 22,22.5 19,27 Z'),
  },
  long: {
    overBody: P('M15,26 C15,12 22,7 32,7 C42,7 49,12 49,26 L51,57 C49,59 45,59.5 42,59 L40.5,44 L23.5,44 L22,59 C19,59.5 15,59 13,57 Z'),
    front: P('M17.5,31 C16,15 24,8 33,8 C42,8 48.5,15 46.5,31 C45.5,24 42,19 35,17 C30,22 24,25 17.5,31 Z'),
    noEars: true,
  },
  bun: {
    back: C(32, 7, 7.5),
    front: P('M17.5,29 C16.5,16 23,9.5 32,9.5 C41,9.5 47.5,16 46.5,29 C45,23 42,20 38,19 L26,19 C22,20 19,23 17.5,29 Z'),
  },
  bald: {},
  beanie: {
    hat: G(P('M16.5,21 C16.5,9.5 23,4.5 32,4.5 C41,4.5 47.5,9.5 47.5,21 Z'), C(32, 4.5, 4)),
    cuff: R(15.5, 17.5, 33, 7, 3.5),
  },
  quiff: { front: P('M17.5,30 C16.5,20 19,14 23.5,11 L21.5,4.5 L28.5,8 L31,1.5 L35.5,7.5 L42.5,4 L41,10.5 C45.5,13.5 47.5,20 46.5,30 C45.5,24.5 43,21 39.5,19.5 C34,21.5 27,21.5 23,19.5 C20.5,21 18.5,24.5 17.5,30 Z') },
  ponytail: {
    back: P('M43,13 C55,13 58,26 54,38 C52.5,42.5 49,44 47,42 C50,35 50,26 44,21 Z'),
    front: P('M17.5,30 C16,16 23,8.5 32,8.5 C41,8.5 48,16 46.5,30 C45,23 41,18.5 34,17.5 C29,20.5 22.5,22 17.5,30 Z'),
  },
  headwrap: {
    hat: G(P('M15.5,28 C15,12 22.5,6 32,6 C41.5,6 49,12 48.5,28 C45,22.5 39,20.5 32,20.5 C25,20.5 19,22.5 15.5,28 Z'), E(32, 6.5, 8, 5.5)),
    cuff: P('M17.5,22 C24,18.5 40,18.5 46.5,22 L47,25.5 C40,22 24,22 17,25.5 Z'),
    noEars: false,
  },
};
const EARS = G(C(19.2, 30.5, 3.3), C(44.8, 30.5, 3.3));
const NECK = R(27, 38, 10, 11, 2);
const TORSO = P('M4,68 C4,55 13,49.5 25,48.5 L39,48.5 C51,49.5 60,55 60,68 Z');
const COLLAR = P('M25,48.5 L32,55 L39,48.5 Z');
const BEARD = P('M18.5,29 C18.5,41 24,48 32,48 C40,48 45.5,41 45.5,29 C44.5,34 42,37.5 38.5,37 C36,36.2 34,35.5 32,35.5 C30,35.5 28,36.2 25.5,37 C22,37.5 19.5,34 18.5,29 Z');
const GLASSES = G(R(21.3, 25.3, 9.8, 8.2, 3), R(32.9, 25.3, 9.8, 8.2, 3));
const HEAD = 'translate(32 30) scale(1.1) translate(-32 -30)';
/**
 * The token: a white die-cut disc, the plate (r 30.2, with a darker edge so it holds on light
 * and dark pages), a band of ring arcs (r 27.6) for other groups, and the figure in an inner
 * disc (r 25), so at least a 5-unit ring of group colour shows whatever the hair.
 */
const FIGURE_R = 25;
const FIGURE = 'translate(32 40) scale(0.85) translate(-32 -40)';
/** Six arcs from the top, clockwise: the `all` ring. */
const ALL_ARCS = ['M32.9,4.415 A27.6,27.6 0 0 1 55.44,17.428', 'M56.34,18.987 A27.6,27.6 0 0 1 56.34,45.013', 'M55.44,46.572 A27.6,27.6 0 0 1 32.9,59.585', 'M31.1,59.585 A27.6,27.6 0 0 1 8.56,46.572', 'M7.66,45.013 A27.6,27.6 0 0 1 7.66,18.987', 'M8.56,17.428 A27.6,27.6 0 0 1 31.1,4.415'];
/** Arcs for other groups, from the lower right, clockwise: tier 1 shows at most 3, tiers 2-3 at most 5. */
const OTHER_ARCS = ['M57.936,41.44 A27.6,27.6 0 0 1 38.554,58.811', 'M36.793,59.181 A27.6,27.6 0 0 1 12.058,51.081', 'M10.857,49.741 A27.6,27.6 0 0 1 5.504,24.271', 'M6.064,22.56 A27.6,27.6 0 0 1 25.446,5.189', 'M27.207,4.819 A27.6,27.6 0 0 1 51.942,12.919'];
/** Plate edges: each plate colour with OKLCH L − 0.2. */
const EDGE: Record<string, string> = { blue: '#25009b', gold: '#9c6a00', green: '#005422', pink: '#ae107c', yellow: '#ba9f00', purple: '#2d004a', neutral: '#a6a9ae' };
/** Skin tones dark enough that ink features vanish on them get light features instead. */
const LIGHT_FEATURES = new Set(['s6', 's7', 's8']);
const CREAM = '#F3EAD8';
/** Role badges, centred on (8, 8) at the top left, drawn in ink on a white disc. */
const ROLE_SHAPE: Record<Exclude<Role, 'none'>, string> = {
  star: 'M8,2.6 L9.6,6.1 L13.3,6.4 L10.5,8.9 L11.3,12.6 L8,10.7 L4.7,12.6 L5.5,8.9 L2.7,6.4 L6.4,6.1 Z',
  shield: 'M8,2.8 L12.6,4.4 L12.6,8 C12.6,10.8 10.6,12.6 8,13.4 C5.4,12.6 3.4,10.8 3.4,8 L3.4,4.4 Z',
  diamond: 'M8,2.4 L13,8 L8,13.6 L3,8 Z',
};

const pickOf = <T extends string>(list: readonly T[], v: unknown, fallback: T): T => (typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : fallback);
const GROUP_NAMES = Object.keys(GROUPS) as Group[];
/** The palette entry for a group: its own name, or another name hashed onto the palette. */
function groupOf(name: string): Group | undefined {
  if (Object.prototype.hasOwnProperty.call(GROUPS, name)) return name as Group;
  if (!name || name === 'none' || name === 'all') return undefined;
  return GROUP_NAMES[hash32(`group\u0000${name}`) % GROUP_NAMES.length]!;
}
/** A comma-separated list, or a JSON list (how an array field reaches a generator). */
function listOf(v: string | undefined): string[] {
  const s = (v ?? '').trim();
  if (s.startsWith('[')) {
    try {
      const a: unknown = JSON.parse(s);
      if (Array.isArray(a)) return a.map((x) => String(x).trim()).filter(Boolean);
    } catch {
      /* not JSON: read as a comma-separated list */
    }
  }
  return s.split(',').map((x) => x.trim()).filter(Boolean);
}
/** Identity channels only: they come first in the table and draw in its order (see meta). */
const IDENTITY_CHANNELS = PEOPLE_CHANNELS.filter((c) => c.role === 'identity');

/** White die-cut contour: the figure once more beneath itself, every fill and stroke white, strokes widened. */
function stickerize(body: string, halo: number): string {
  const under = body
    .replace(/fill="(?!none)[^"]*"/g, `fill="${WHITE}"`)
    .replace(/stroke="[^"]*"/g, `stroke="${WHITE}"`)
    .replace(/stroke-width="[^"]*"/g, `stroke-width="${halo}"`)
    .replace(/ (fill-)?opacity="[^"]*"/g, '');
  return `<g stroke="${WHITE}" stroke-width="${halo}" stroke-linejoin="round" stroke-linecap="round">${under}</g>${body}`;
}

const people: GeneratorModule<PeopleParams> = {
  ...meta,
  render({ fields, seed, params }) {
    const tier = params.detail === 3 ? 3 : params.detail === 2 ? 2 : 1;
    // Identity: the assigned code, completed from the key (the identity tools' first candidate).
    const drawn = candidate(fields.key ?? seed, 0, IDENTITY_CHANNELS);
    const code = parseCode(fields.identity);
    const get = (k: string) => (typeof code[k] === 'string' ? code[k] : drawn[k]);
    const hair = pickOf(HAIRS, get('hair'), 'crop');
    const hairKey = pickOf(Object.keys(HAIR_COLOURS) as (keyof typeof HAIR_COLOURS)[], get('hairColour'), 'black');
    const topKeys = Object.keys(TOPS) as (keyof typeof TOPS)[];
    const topKey = pickOf(topKeys, get('top'), 'navy');
    const skinKey = pickOf(Object.keys(SKINS) as (keyof typeof SKINS)[], get('skin'), 's3');
    const face = pickOf(FACES, get('face'), 'oval');
    const beard = get('beard') === 'full';
    const glasses = get('glasses') === 'bold';
    const accessory = pickOf(ACCESSORIES, get('accessory'), 'none');
    const hatKey = topKeys[(topKeys.indexOf(topKey) + HAT_STEP) % topKeys.length]!;
    const skin = SKINS[skinKey];
    const hairC = HAIR_COLOURS[hairKey];
    const H = HAIR[hair];

    // Meaning: plate, pips, role badge.
    const groupField = (fields.group ?? '').trim();
    const everywhere = groupField === 'all';
    const primary = groupOf(groupField);
    const others: Group[] = [];
    for (const g of listOf(fields.also)) {
      const p = groupOf(g);
      if (p && p !== primary && !others.includes(p)) others.push(p);
    }
    const role = pickOf(ROLES, (fields.role ?? '').trim(), 'none');

    // Figure.
    let body = '';
    if (H.back) body += `<g transform="${HEAD}">${H.back({ fill: hairC })}</g>`;
    body += TORSO({ fill: TOPS[topKey] });
    if (H.overBody) body += `<g transform="${HEAD}">${H.overBody({ fill: hairC })}</g>`;
    body += NECK({ fill: skin }) + COLLAR({ fill: skin });
    if (accessory === 'bowtie') body += `<path d="M25.5,47 L32,50.5 L25.5,54 Z M38.5,47 L32,50.5 L38.5,54 Z" fill="${TOPS[hatKey]}"/>` + C(32, 50.5, 1.9)({ fill: CUFF[hatKey] });
    let head = '';
    if (!H.noEars) head += EARS({ fill: skin });
    head += FACE[face]({ fill: skin });
    if (beard) head += BEARD({ fill: hairC });
    const light = LIGHT_FEATURES.has(skinKey);
    const eyeR = tier === 1 ? 2.6 : 2.2;
    // On dark skin the eyes get a white rim, so they keep their contrast at 24 px.
    if (light) head += C(27, 30, eyeR + 0.9)({ fill: WHITE }) + C(37, 30, eyeR + 0.9)({ fill: WHITE });
    head += C(27, 30, eyeR)({ fill: INK }) + C(37, 30, eyeR)({ fill: INK });
    if (tier >= 2) head += C(27.8, 29.1, 0.75)({ fill: WHITE }) + C(37.8, 29.1, 0.75)({ fill: WHITE });
    if (tier >= 2 && !glasses) head += `<path d="M24.3,24.6 Q27,23 29.7,24.6 M34.3,24.6 Q37,23 39.7,24.6" fill="none" stroke="${light ? CREAM : INK}" stroke-width="1.4" stroke-linecap="round"/>`;
    if (tier >= 2) head += `<ellipse cx="23.8" cy="35" rx="2.6" ry="1.6" fill="#F07A7A" opacity=".35"/><ellipse cx="40.2" cy="35" rx="2.6" ry="1.6" fill="#F07A7A" opacity=".35"/>`;
    head += `<path d="M28.6,36.4 Q32,39.6 35.4,36.4" fill="none" stroke="${light ? CREAM : beard ? BEARD_MOUTH[skinKey] : INK}" stroke-width="${tier === 1 ? 2.2 : 1.8}" stroke-linecap="round"/>`;
    if (H.front) head += H.front({ fill: hairC });
    if (H.hat) head += H.hat({ fill: TOPS[hatKey] }) + (H.cuff ? H.cuff({ fill: CUFF[hatKey] }) : '');
    if (accessory === 'earrings') head += C(18.6, 36.2, 1.7)({ fill: '#F2C94C' }) + C(45.4, 36.2, 1.7)({ fill: '#F2C94C' });
    if (accessory === 'headphones') head += `<path d="M15.5,29 C15,7.5 49,7.5 48.5,29" fill="none" stroke="${CUFF[hatKey]}" stroke-width="3" stroke-linecap="round"/>` + R(12.5, 24.5, 6.5, 11.5, 3)({ fill: TOPS[hatKey] }) + R(45, 24.5, 6.5, 11.5, 3)({ fill: TOPS[hatKey] });
    if (glasses) {
      const gw = tier === 1 ? 2.9 : 2.3;
      const frame = light ? CREAM : INK;
      head += GLASSES({ fill: WHITE, 'fill-opacity': 0.22, stroke: frame, 'stroke-width': gw }) + `<path d="M31.1,29 L32.9,29" stroke="${frame}" stroke-width="${gw}"/>`;
    }
    body += `<g transform="${HEAD}">${head}</g>`;

    // Assembly: token, plate, ring arcs, the figure in its inner disc, role badge.
    const plateKey = everywhere ? 'neutral' : primary ?? (params.emptyPlate === 'neutral' ? 'neutral' : undefined);
    let out = '';
    if (tier >= 2) out += `<circle cx="32.8" cy="33.4" r="30.6" fill="${INK}" opacity=".18"/>`;
    if (plateKey) {
      const fill = plateKey === 'neutral' ? NEUTRAL_PLATE : GROUPS[plateKey];
      out += `<circle cx="32" cy="32" r="31.6" fill="${WHITE}"/><circle cx="32" cy="32" r="30.2" fill="${fill}" stroke="${EDGE[plateKey]}" stroke-width="1.2"/>`;
    }
    const arcs = everywhere ? GROUP_NAMES.map((g, i) => [ALL_ARCS[i]!, g] as const) : others.slice(0, tier === 1 ? 3 : 5).map((g, i) => [OTHER_ARCS[i]!, g] as const);
    for (const [d, g] of arcs) out += `<path d="${d}" fill="none" stroke="${WHITE}" stroke-width="6.4"/><path d="${d}" fill="none" stroke="${GROUPS[g]}" stroke-width="4.2"/>`;
    const halo = tier === 3 ? 5.6 : HALO;
    // A clip id unique to the drawing, so several inline sigils on one page never share one.
    const clip = `sgs-p${hash32(body).toString(36)}`;
    out += `<clipPath id="${clip}"><circle cx="32" cy="32" r="${FIGURE_R}"/></clipPath>`;
    out += `<g clip-path="url(#${clip})"><g transform="${FIGURE}">${stickerize(body, halo)}</g></g>`;
    out += `<circle cx="32" cy="32" r="${FIGURE_R}" fill="none" stroke="${WHITE}" stroke-width="1.4"/>`;
    if (role !== 'none') out += `<circle cx="8" cy="8" r="6.8" fill="${WHITE}" stroke="${INK}" stroke-width="0.8"/><path d="${ROLE_SHAPE[role]}" fill="${INK}"/>`;
    return svgImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${out}</svg>`);
  },
};

export default people;
