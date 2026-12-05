/** Catalog manifest and params schema for the `objects@1` extra (Node side). */
import { z } from 'zod';
import { defineGeneratorManifest } from '../../node/define.js';
import { OBJECTS_KIND } from './kind.js';
import { meta as mod } from './meta.js';

export default defineGeneratorManifest(
  mod,
  () => import('./v1.js'),
  {
    name: 'Objects (extra)',
    description: 'A tool (an agent tool, a skill, a command, a service) as a friendly flat object on a rounded-square plate in its owner group\'s colour: the object (wrench, gear, magnifier, pen, book, chart, chat, globe, database, clock, envelope, bulb), its body colour, its tilt and a small tag tell tools apart, and the tool\'s kind can choose the object. Pairs with `people@1` and `buildings@1`: circle for a person, arch for a group, square for a tool, one colour per group.',
    category: 'avatar', role: 'generator',
    upstream: { name: 'sigilsmith', url: null, npm: null, lastRelease: null, maintenance: 'active' },
    license: { spdx: 'MIT', mitCompatible: true, restrictions: [], notes: 'Art drawn in-house for sigilsmith.' },
    runtime: { browser: true, node: true, edge: true, webgpu: false, network: false },
    cost: { model: 'free', notes: '' }, requiresSecret: false,
    style: 'illustrative', semanticLevel: 'metadata',
    sizeRange: { minPx: 24, maxPx: 256, basis: 'estimate' }, outputFormat: ['svg'],
    latency: { typicalMs: 0.05, basis: 'estimate' },
    usage: 'Inputs `identity` (a code from `sigilsmith identity --generator objects@1`, which reads the tool\'s `kind` to choose the object) and `group` (the owner group\'s colour name or `none`). Set `detail` per surface: 1 for lists (≤ 47 px), 2 for 48-95 px, 3 for 96 px and up.',
  },
  z.object({
    detail: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(mod.defaults.detail).describe('Level of detail: 1 for 47 px and below, 2 for 48-95 px (shading and the tag), 3 for 96 px and up.'),
    emptyPlate: z.enum(['neutral', 'none']).default(mod.defaults.emptyPlate).describe('Plate for a tool with no owner group.'),
  }).strict(),
  {
    tier: 'extra',
    identity: OBJECTS_KIND,
    fixtures: [
      { fields: { key: 'tool-search' } },
      { fields: { key: 'tool-mail', identity: 'object=envelope;body=coral;tilt=left;tag=spark', group: 'blue' }, params: { detail: 2 } },
      { fields: { key: 'tool-clock', identity: 'object=clock;body=sky;tilt=upright;tag=star', group: 'gold' }, params: { detail: 3 } },
      { fields: { key: 'tool-db', identity: 'object=database;body=violet;tilt=right', group: 'team-data' } },
      { fields: { key: 'tool-free', identity: 'object=globe;body=teal', group: 'none' }, params: { emptyPlate: 'none' } },
    ],
  },
);
