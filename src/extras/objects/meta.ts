/**
 * `objects@1` identity, defaults and channel table: plain data, no drawing code.
 *
 * Part of the frozen output contract of `objects@1`: the names, the palettes and their order
 * below decide what a given identity code draws.
 *
 * A tool (an agent's tool, a skill, a command, a service) drawn as a friendly flat object on
 * a rounded-square plate in its owner group's colour, the same colour the group's building
 * and members wear. The plate's shape tells the three apart at any size: a person is on a
 * circle, a group on an arch, a tool on a rounded square. Which object it is can come from
 * the tool's kind (`search` → magnifier) through the identity tools; its colour, tilt and
 * tag keep tools of one kind apart. Design and research: `docs/design/illustrated-identity.md`.
 */
import type { Channel } from '../../identity/index.js';
import type { GeneratorMeta } from '../../types.js';
import { GROUPS } from '../_shared/groups.js';

export { GROUPS };
export const OBJECTS = ['wrench', 'gear', 'magnifier', 'pen', 'book', 'chart', 'chat', 'globe', 'database', 'clock', 'envelope', 'bulb'] as const;
/** Object body colours: bright enough to read on every plate; the identity tools refuse one too close to the plate's colour. */
export const BODIES = { coral: '#F0735A', teal: '#22A39A', sky: '#4FA8E8', amber: '#F5B13D', violet: '#9B79E0', slate: '#5D6B80' } as const;
export const TILTS = ['upright', 'left', 'right'] as const;
export const TAGS = ['none', 'spark', 'dot', 'star'] as const;

export type ObjectName = (typeof OBJECTS)[number];
export type Body = keyof typeof BODIES;
export type Tilt = (typeof TILTS)[number];
export type Tag = (typeof TAGS)[number];

/**
 * Words that choose an object from a tool's kind (`sigilsmith identity --kind-field`). A kind
 * is matched word by word, first match wins, in this table's order. Used when assigning,
 * never when drawing, so it may grow within the major.
 */
export const OBJECT_WORDS: Readonly<Record<ObjectName, readonly string[]>> = {
  magnifier: ['search', 'find', 'query', 'lookup', 'inspect', 'scan', 'browse', 'grep', 'discover'],
  pen: ['write', 'edit', 'draft', 'compose', 'note', 'annotate', 'author', 'rewrite'],
  book: ['doc', 'docs', 'read', 'knowledge', 'wiki', 'learn', 'reference', 'library', 'manual', 'guide'],
  chart: ['analytics', 'stat', 'stats', 'report', 'metric', 'metrics', 'dashboard', 'plot', 'chart', 'graph'],
  chat: ['chat', 'message', 'talk', 'reply', 'comment', 'notify', 'slack', 'discuss'],
  envelope: ['mail', 'email', 'inbox', 'send', 'letter', 'newsletter'],
  globe: ['web', 'http', 'fetch', 'internet', 'browser', 'url', 'api', 'site', 'online'],
  database: ['store', 'storage', 'database', 'db', 'sql', 'memory', 'cache', 'save', 'data', 'index'],
  clock: ['schedule', 'time', 'cron', 'calendar', 'remind', 'reminder', 'timer', 'deadline'],
  bulb: ['idea', 'suggest', 'think', 'brainstorm', 'plan', 'research', 'insight'],
  gear: ['setting', 'settings', 'config', 'configure', 'automation', 'automate', 'run', 'process', 'workflow', 'job', 'deploy'],
  wrench: ['fix', 'repair', 'build', 'maintain', 'tool', 'debug', 'admin', 'install'],
};

export interface ObjectsParams {
  /** Level of detail: 1 for 47 px and below (lists), 2 for 48-95 px (shading and the tag), 3 for 96 px and up (finer details). */
  detail: 1 | 2 | 3;
  /** Plate when the tool has no owner group: `neutral` (a quiet grey square with an edge) or `none`. */
  emptyPlate: 'neutral' | 'none';
}

export const meta: GeneratorMeta<ObjectsParams> = {
  id: 'objects',
  major: 1,
  kind: 'semantic',
  determinism: 'pure',
  regeneration: 'never',
  defaults: { detail: 1, emptyPlate: 'neutral' },
  // `identity`: the code the builder assigned (`object=magnifier;body=teal;...`); missing
  // channels are drawn from the key. `group`: the owner group's colour name or `none`.
  defaultInputs: ['$key', { field: 'identity', as: 'identity' }, { field: 'group', as: 'group' }],
};

/**
 * Identity channels come first and draw in this order (`candidate`, `maximin@1`), so the
 * order is frozen: a new identity channel, or a reordering, is a new major. The encode
 * channel after them only describes meaning for the identity tools and draws nothing.
 */
export const OBJECTS_CHANNELS: readonly Channel[] = [
  { name: 'object', kind: 'category', levels: OBJECTS, role: 'identity', weight: 4 },
  { name: 'body', kind: 'colour', levels: Object.keys(BODIES), colours: Object.values(BODIES), role: 'identity', weight: 3 },
  { name: 'tilt', kind: 'category', levels: TILTS, role: 'identity', weight: 2 },
  { name: 'tag', kind: 'category', levels: TAGS, role: 'identity', weight: 1.5, minPx: 48 },
  { name: 'group', kind: 'colour', levels: Object.keys(GROUPS), colours: Object.values(GROUPS), role: 'encode', weight: 4 },
];
