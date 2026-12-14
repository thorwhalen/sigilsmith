/**
 * `emoji@2` identity and defaults: plain data, no drawing code and no dependencies.
 * Part of the frozen output contract of `emoji@2` (`emoji@1` stays as it was).
 */
import type { GeneratorMeta } from '../../types.js';
import type { EmojiParams } from './meta.js';

export type { EmojiParams };

export const meta: GeneratorMeta<EmojiParams> = {
  id: 'emoji',
  major: 2,
  kind: 'semantic',
  determinism: 'pure',
  defaults: { shape: 'rounded', keywords: true },
  defaultInputs: ['$label', 'tags', '$key'],
};
