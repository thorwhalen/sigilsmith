/**
 * `emoji@2`: an emoji on a tinted tile (illustrative × metadata), in-house.
 *
 * What changed from `emoji@1`: the keyword table has the everyday words and verbs (so
 * "water", "plant" and "walk" find 💧, 🪴 and 🚶); the words of a label are tried from the last to the first, tags first of all (the
 * head of an English phrase comes last: "Log water" is about water, not about logs);
 * plurals are stemmed ("plants"); function words never pick; and when no word matches, the
 * pick falls back to a neutral set of shapes and colours, never to an animal or an object
 * that would read as the answer.
 *
 * The background hue always comes from the key. Emoji glyphs are drawn by the viewer's
 * system font: the choice is deterministic, the pixels are not.
 *
 * Frozen: this module's output for a given seed and params never changes.
 */
import { hash32 } from '../../hash.js';
import { paletteFromHash } from '../../palette.js';
import { svgDoc, svgImage, tile } from '../../svg.js';
import type { GeneratorModule } from '../../types.js';
import { lookup, STOP_WORDS } from './keywords2.js';
import { meta, type EmojiParams } from './meta2.js';

export type { EmojiParams };

/** What a miss draws: plain shapes and colours, which claim nothing about the item. */
export const NEUTRAL = [
  '🔴', '🟠', '🟡', '🟢', '🔵', '🟣', '🟤', '⚫', '⚪', '🟥', '🟧', '🟨', '🟩', '🟦', '🟪', '🟫', '⬛', '⬜',
  '🔶', '🔷', '🔸', '🔹', '🔺', '🔻', '💠', '🔘', '◼️', '◻️', '▪️', '▫️', '🔳', '🔲',
];

/** The word, then its singular: "plants" -> "plant", "batteries" -> "battery", "boxes" -> "box". */
function forms(word: string): string[] {
  const out = [word];
  if (word.endsWith('ies') && word.length > 4) out.push(`${word.slice(0, -3)}y`);
  if (word.endsWith('es') && word.length > 3) out.push(word.slice(0, -2));
  if (word.endsWith('s') && word.length > 3) out.push(word.slice(0, -1));
  return out;
}

function pick(words: string[]): string | undefined {
  for (let i = words.length - 1; i >= 0; i--) {
    const word = words[i]!;
    if (STOP_WORDS.has(word)) continue;
    for (const form of forms(word)) {
      const glyph = lookup(form);
      if (glyph) return glyph;
    }
  }
  return undefined;
}

const words = (text: string | undefined) => (text ?? '').toLocaleLowerCase('en-US').split(/[^\p{L}\p{N}]+/u).filter(Boolean);

const emoji: GeneratorModule<EmojiParams> = {
  ...meta,
  render({ fields, seed, params }) {
    const h = hash32(fields.key ?? seed);
    // Tags are the owner's own keywords: they come last, so they are tried first.
    const all = [...words(fields.label), ...words(fields.title), ...words(fields.tags)];
    const glyph = (params.keywords ? pick(all) : undefined) ?? NEUTRAL[h % NEUTRAL.length]!;
    const pal = paletteFromHash(h, { backgroundLightness: 0.9, chroma: 0.12 });
    const body = tile(pal.background, params.shape) + `<text x="50" y="50" dy="0.35em" text-anchor="middle" font-size="56" font-family="'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif">${glyph}</text>`;
    return svgImage(svgDoc(body));
  },
};

export default emoji;
