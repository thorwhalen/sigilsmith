/**
 * `buildings@1` identity, defaults and channel table: plain data, no drawing code.
 *
 * Part of the frozen output contract of `buildings@1`: the names, the palettes and their
 * order below decide what a given identity code draws.
 *
 * A group (a team, a department) drawn as a building on an arch plate in the group's
 * colour, the same colour its members wear on their plates (`people@1`). Its size class
 * (house, shop, office, tower) and floors come from its member count, never from its rank;
 * its look within a class (wall, roof style, width, an extra) is identity. Design and
 * research: `docs/design/illustrated-identity.md`.
 */
import type { Channel } from '../../identity/index.js';
import type { GeneratorMeta } from '../../types.js';
import { GROUPS } from '../_shared/groups.js';

export { GROUPS };
/** Wall colours, muted, so the group colour on the roof stays the loudest thing. */
export const WALLS = { cream: '#F0E6D2', sand: '#DCC7A0', stone: '#C2BDB4', brick: '#A9705F', slate: '#8796A8', sage: '#A9B596' } as const;
/** Roof (top element) style within the class: house gable / flat / hip, shop scallop / straight / false front, office parapet / sawtooth / clock, tower spire / antenna / dome. */
export const ROOFS = ['classic', 'modern', 'fancy'] as const;
export const WIDTHS = ['narrow', 'medium', 'wide'] as const;
export const EXTRAS = ['none', 'flag', 'tree', 'lamp'] as const;
/** Size classes, smallest first. */
export const CLASSES = ['house', 'shop', 'office', 'tower'] as const;

export type Wall = keyof typeof WALLS;
export type Roof = (typeof ROOFS)[number];
export type Width = (typeof WIDTHS)[number];
export type Extra = (typeof EXTRAS)[number];
export type BuildingClass = (typeof CLASSES)[number];

export interface BuildingsParams {
  /** Level of detail: 1 for 47 px and below (lists), 2 for 48-95 px (adds window grids and a 4-letter sign), 3 for 96 px and up (the name up to 10 letters). */
  detail: 1 | 2 | 3;
  /** Member counts at which a group becomes a shop, an office, a tower (an estimate to tune per app). */
  shopFrom: number;
  officeFrom: number;
  towerFrom: number;
  /** Plate when the group has no colour: `neutral` (a quiet grey arch) or `none`. */
  emptyPlate: 'neutral' | 'none';
}

export const meta: GeneratorMeta<BuildingsParams> = {
  id: 'buildings',
  major: 1,
  kind: 'semantic',
  determinism: 'pure',
  regeneration: 'never',
  defaults: { detail: 1, shopFrom: 5, officeFrom: 10, towerFrom: 30, emptyPlate: 'neutral' },
  // `identity`: the code the builder assigned (`wall=brick;roof=fancy;...`); missing channels
  // are drawn from the key. `group`: a group colour name or `none`. `members`: a count, or
  // the member list itself. `name`: the sign text (shown from detail 2).
  defaultInputs: ['$key', { field: 'identity', as: 'identity' }, { field: 'group', as: 'group' }, { field: 'members', as: 'members' }, { field: 'name', as: 'name' }],
};

/**
 * Identity channels come first and draw in this order (`candidate`, `maximin@1`), so the
 * order is frozen: a new identity channel, or a reordering, is a new major. Encode channels
 * after them only describe meaning for the identity tools and draw nothing.
 */
export const BUILDINGS_CHANNELS: readonly Channel[] = [
  { name: 'roof', kind: 'category', levels: ROOFS, role: 'identity', weight: 4 },
  { name: 'wall', kind: 'colour', levels: Object.keys(WALLS), colours: Object.values(WALLS), role: 'identity', weight: 3 },
  { name: 'width', kind: 'ordinal', levels: WIDTHS, role: 'identity', weight: 2 },
  { name: 'extra', kind: 'category', levels: EXTRAS, role: 'identity', weight: 2, minPx: 32 },
  { name: 'group', kind: 'colour', levels: Object.keys(GROUPS), colours: Object.values(GROUPS), role: 'encode', weight: 4 },
  { name: 'class', kind: 'ordinal', levels: CLASSES, role: 'encode', weight: 4 },
];
