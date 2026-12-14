/** Catalog manifest and params schema for `emoji@2` (Node side). */
import { z } from 'zod';
import { defineGeneratorManifest } from '../../node/define.js';
import { meta as mod } from './meta2.js';

export default defineGeneratorManifest(
  mod,
  () => import('./v2.js'),
  {
    name: 'Emoji tile (everyday words)', description: 'An emoji chosen by keyword on a tinted tile: a table of everyday nouns and verbs, the last word of a label first, plurals stemmed, and a neutral shape instead of a random emoji when nothing matches.',
    category: 'emoji', role: 'generator',
    upstream: { name: 'sigilsmith', url: null, npm: null, lastRelease: null, maintenance: 'active' },
    license: { spdx: 'MIT', mitCompatible: true, restrictions: [], notes: 'Glyphs are drawn by the viewer\'s emoji font; no emoji artwork is shipped.' },
    runtime: { browser: true, node: true, edge: true, webgpu: false, network: false },
    cost: { model: 'free', notes: 'Choice is deterministic, pixels are not (system emoji fonts differ).' }, requiresSecret: false,
    style: 'illustrative', semanticLevel: 'metadata',
    sizeRange: { minPx: 20, maxPx: 128, basis: 'estimate' }, outputFormat: ['svg'],
    latency: { typicalMs: 0.05, basis: 'estimate' },
  },
  z.object({
    shape: z.enum(['square', 'rounded', 'circle']).default(mod.defaults.shape).describe('Tile shape.'),
    keywords: z.boolean().default(mod.defaults.keywords).describe('Match label words and tags against the keyword table; off draws a neutral shape from the key.'),
  }).strict(),
);
