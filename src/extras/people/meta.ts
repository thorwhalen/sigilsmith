/**
 * `people@1` identity, defaults and channel table: plain data, no drawing code.
 *
 * Part of the frozen output contract of `people@1`: the part names, the palettes and
 * their order below decide what a given identity code draws.
 *
 * The art direction ("sticker token": geometric parts, a white die-cut contour, a plate
 * in the group's colour) and the palettes come from the design work behind issue #27
 * (`docs/design/illustrated-identity.md`); the channel roles from
 * `docs/research/illustrated-identity/synthesis.md`.
 */
import type { Channel } from '../../identity/index.js';
import type { GeneratorMeta } from '../../types.js';

/** Hair or headwear silhouette: the strongest identity cue at small sizes. */
export const HAIRS = ['crop', 'bob', 'afro', 'long', 'bun', 'bald', 'beanie', 'quiff', 'ponytail', 'headwrap'] as const;
export const HAIR_COLOURS = { black: '#2A2030', brown: '#6B4518', copper: '#C0622E', blond: '#F2D27A', silver: '#CBC8C4' } as const;
/** Top colours: muted, spread in lightness so they survive colour-blind vision; never a group colour. */
export const TOPS = { navy: '#1F2A44', periwinkle: '#7486B7', olive: '#7D6C29', plum: '#6A4A7E', chocolate: '#6A3E1E', khaki: '#B29860', cream: '#EEF0DC', sky: '#7EBFD0' } as const;
/** Skin tones, light to dark (a cartoon compression of a 10-step scale). Representation, never meaning. */
export const SKINS = { s1: '#F7DCCB', s2: '#EFC3A4', s3: '#E0A985', s4: '#C98E66', s5: '#AD7450', s6: '#8C5A3C', s7: '#6B432D', s8: '#4A2E21' } as const;
export const FACES = ['oval', 'round', 'square'] as const;
/**
 * Group colours, in prefix order: the builder gives them first seen first, so a new group never
 * recolours an earlier one. Frozen: a name not in this table is hashed onto it, and `all`
 * draws one arc per entry, so the table never changes within a major.
 * Worst-case ΔEOK 0.145 across normal, deutan and protan vision.
 */
export const GROUPS = { blue: '#4A4AE0', gold: '#DCA828', green: '#009059', pink: '#F45FBA', yellow: '#FBE000', purple: '#633086' } as const;
export const ROLES = ['none', 'star', 'shield', 'diamond'] as const;
/** Accessories: readable from about 48 px; they raise the space past 1,000 clearly distinct people at 64 px. */
export const ACCESSORIES = ['none', 'headphones', 'earrings', 'bowtie'] as const;

export type Hair = (typeof HAIRS)[number];
export type HairColour = keyof typeof HAIR_COLOURS;
export type Top = keyof typeof TOPS;
export type Skin = keyof typeof SKINS;
export type Face = (typeof FACES)[number];
export type Group = keyof typeof GROUPS;
export type Role = (typeof ROLES)[number];
export type Accessory = (typeof ACCESSORIES)[number];

export interface PeopleParams {
  /** Level of detail: 1 for 47 px and below (lists), 2 for 48-95 px, 3 for 96 px and up. The host picks it per surface. */
  detail: 1 | 2 | 3;
  /** Plate when the item has no group: `neutral` (a quiet grey disc) or `none` (no plate). */
  emptyPlate: 'neutral' | 'none';
}

export const meta: GeneratorMeta<PeopleParams> = {
  id: 'people',
  major: 1,
  kind: 'semantic',
  determinism: 'pure',
  regeneration: 'never',
  defaults: { detail: 1, emptyPlate: 'neutral' },
  // `identity`: the code the builder assigned (`hair=afro;hairColour=black;...`); missing
  // channels are drawn from the key. `group`: a group colour name, `all` or `none`.
  // `groups`: other groups (comma-separated). `role`: a role badge.
  defaultInputs: ['$key', { field: 'identity', as: 'identity' }, { field: 'group', as: 'group' }, { field: 'groups', as: 'also' }, { field: 'role', as: 'role' }],
};

/**
 * Identity channels come first and draw in this order (`candidate`, `maximin@1`), so the
 * order is frozen: a new identity channel, or a reordering, is a new major. Encode channels
 * after them only describe meaning for the identity tools and draw nothing.
 */
export const PEOPLE_CHANNELS: readonly Channel[] = [
  { name: 'hair', kind: 'category', levels: HAIRS, role: 'identity', weight: 5 },
  { name: 'hairColour', kind: 'colour', levels: Object.keys(HAIR_COLOURS), colours: Object.values(HAIR_COLOURS), role: 'identity', weight: 3 },
  { name: 'top', kind: 'colour', levels: Object.keys(TOPS), colours: Object.values(TOPS), role: 'identity', weight: 3 },
  { name: 'beard', kind: 'category', levels: ['none', 'full'], role: 'identity', weight: 2, prior: [3, 1] },
  { name: 'glasses', kind: 'category', levels: ['none', 'bold'], role: 'identity', weight: 2, prior: [2, 1] },
  { name: 'face', kind: 'category', levels: FACES, role: 'identity', weight: 1, minPx: 32 },
  // Representation: sampled uniformly, weighted low so it never carries identity on its own.
  { name: 'skin', kind: 'ordinal', levels: Object.keys(SKINS), role: 'identity', weight: 0.5 },
  { name: 'accessory', kind: 'category', levels: ACCESSORIES, role: 'identity', weight: 1.5, minPx: 48, prior: [2, 1, 1, 1] },
  { name: 'group', kind: 'colour', levels: Object.keys(GROUPS), colours: Object.values(GROUPS), role: 'encode', weight: 4 },
  { name: 'also', kind: 'set', levels: Object.keys(GROUPS), role: 'encode', weight: 1 },
  { name: 'role', kind: 'category', levels: ROLES, role: 'encode', weight: 1 },
];
