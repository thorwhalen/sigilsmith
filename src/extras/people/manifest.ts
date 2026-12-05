/** Catalog manifest and params schema for the `people@1` extra (Node side). */
import { z } from 'zod';
import { defineGeneratorManifest } from '../../node/define.js';
import { PEOPLE_KIND } from './kind.js';
import { meta as mod } from './meta.js';

export default defineGeneratorManifest(
  mod,
  () => import('./v1.js'),
  {
    name: 'People (extra)',
    description: 'A friendly cartoon bust for a person-like item (an agent, a user): hair or headwear, hair colour, top, beard, glasses and face shape carry who it is; a plate in the group colour, ring arcs for other groups (or for every group) and a role badge carry what it belongs to. Pair it with `sigilsmith/identity` to keep a population distinct.',
    category: 'avatar', role: 'generator',
    upstream: { name: 'sigilsmith', url: null, npm: null, lastRelease: null, maintenance: 'active' },
    license: { spdx: 'MIT', mitCompatible: true, restrictions: [], notes: 'Art drawn in-house for sigilsmith.' },
    runtime: { browser: true, node: true, edge: true, webgpu: false, network: false },
    cost: { model: 'free', notes: '' }, requiresSecret: false,
    style: 'illustrative', semanticLevel: 'metadata',
    sizeRange: { minPx: 24, maxPx: 256, basis: 'estimate' }, outputFormat: ['svg'],
    latency: { typicalMs: 0.1, basis: 'estimate' },
    usage: 'Inputs `identity` (a code from `sigilsmith identity`), `group` (a group colour name, `all` or `none`), `groups` (others, comma-separated), `role`. Set `detail` per surface: 1 for lists (≤ 47 px), 2 for 48-95 px, 3 for 96 px and up.',
  },
  z.object({
    detail: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(mod.defaults.detail).describe('Level of detail: 1 for 47 px and below, 2 for 48-95 px, 3 for 96 px and up.'),
    emptyPlate: z.enum(['neutral', 'none']).default(mod.defaults.emptyPlate).describe('Plate for an item with no group.'),
  }).strict(),
  {
    tier: 'extra',
    identity: PEOPLE_KIND,
    fixtures: [
      { fields: { key: 'agent-ada' } },
      { fields: { key: 'agent-bo', identity: 'hair=bob;hairColour=copper;top=plum;skin=s1;face=round;glasses=bold;beard=none', group: 'blue', also: 'green,pink', role: 'star' }, params: { detail: 3 } },
      { fields: { key: 'agent-gus', identity: 'hair=bald;beard=full;skin=s6', group: 'all' }, params: { detail: 2 } },
      { fields: { key: 'agent-hal', identity: 'hair=beanie;top=chocolate', group: 'team-ops', also: 'blue,gold,green,pink,purple' } },
      { fields: { key: 'agent-ivy', identity: 'hair=headwrap;skin=s8;glasses=bold' }, params: { emptyPlate: 'none' } },
    ],
  },
);
