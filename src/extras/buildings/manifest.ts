/** Catalog manifest and params schema for the `buildings@1` extra (Node side). */
import { z } from 'zod';
import { defineGeneratorManifest } from '../../node/define.js';
import { BUILDINGS_KIND } from './kind.js';
import { meta as mod } from './meta.js';

export default defineGeneratorManifest(
  mod,
  () => import('./v1.js'),
  {
    name: 'Buildings (extra)',
    description: 'A group (a team, a department) as a friendly cartoon building on an arch plate in the group colour: its member count sets the size class (house, shop, office, tower) and floors; wall colour, roof style, width and one extra (flag, tree, street lamp) tell groups apart; a sign shows the name from 48 px. Pairs with `people@1`: the same group colour on the building and on its members.',
    category: 'avatar', role: 'generator',
    upstream: { name: 'sigilsmith', url: null, npm: null, lastRelease: null, maintenance: 'active' },
    license: { spdx: 'MIT', mitCompatible: true, restrictions: [], notes: 'Art drawn in-house for sigilsmith.' },
    runtime: { browser: true, node: true, edge: true, webgpu: false, network: false },
    cost: { model: 'free', notes: '' }, requiresSecret: false,
    style: 'illustrative', semanticLevel: 'metadata',
    sizeRange: { minPx: 24, maxPx: 256, basis: 'estimate' }, outputFormat: ['svg'],
    latency: { typicalMs: 0.1, basis: 'estimate' },
    usage: 'Inputs `identity` (a code from `sigilsmith identity --generator buildings@1`), `group` (a group colour name or `none`), `members` (a count or the member list), `name` (the sign). Set `detail` per surface: 1 for lists (≤ 47 px), 2 for 48-95 px, 3 for 96 px and up.',
  },
  z.object({
    detail: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(mod.defaults.detail).describe('Level of detail: 1 for 47 px and below, 2 for 48-95 px (4-letter sign), 3 for 96 px and up (the name, up to 10 letters).'),
    shopFrom: z.number().int().positive().default(mod.defaults.shopFrom).describe('Members from which a group is a shop.'),
    officeFrom: z.number().int().positive().default(mod.defaults.officeFrom).describe('Members from which a group is an office (2-4 floors).'),
    towerFrom: z.number().int().positive().default(mod.defaults.towerFrom).describe('Members from which a group is a tower (5-9 floors).'),
    emptyPlate: z.enum(['neutral', 'none']).default(mod.defaults.emptyPlate).describe('Plate for a group with no colour.'),
  }).strict(),
  {
    tier: 'extra',
    identity: BUILDINGS_KIND,
    fixtures: [
      { fields: { key: 'team-studio' } },
      { fields: { key: 'team-ops', identity: 'roof=classic;wall=sand;width=wide;extra=lamp', group: 'gold', members: '6', name: 'Ops' }, params: { detail: 2 } },
      { fields: { key: 'team-lab', identity: 'roof=classic;wall=stone;width=medium;extra=flag', group: 'blue', members: '14', name: 'Research Lab' }, params: { detail: 3 } },
      { fields: { key: 'team-data', identity: 'roof=fancy;wall=slate;width=narrow;extra=tree', group: 'green', members: '["a","b","c","d","e","f","g","h","i","j","k","l","m","n","o","p","q","r","s","t","u","v","w","x","y","z","aa","bb","cc","dd","ee","ff","gg","hh","ii","jj","kk","ll","mm","nn"]' } },
      { fields: { key: 'team-<&>', group: 'none', members: '3', name: 'R&D <x>' }, params: { detail: 3, emptyPlate: 'none' } },
    ],
  },
);
