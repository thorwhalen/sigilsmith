/**
 * `emoji@2`: an emoji on a tinted tile (illustrative × metadata), in-house.
 *
 * What changed from `emoji@1`: the keyword table has the everyday words and verbs (so
 * "water", "plant" and "walk" find 💧, 🪴 and 🚶); tags are tried first, then the words of a label from the last to the first (the head of
 * an English phrase comes last: "Log water" is about water, not about logs), and words that only
 * name a kind of record ("log", "timer", "tracker") pick only when no other word does;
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
import { isWeak, lookup, STOP_WORDS } from './keywords2.js';
import { meta, type EmojiParams } from './meta2.js';

export type { EmojiParams };

/** What a miss draws: plain shapes and colours, which claim nothing about the item. No white or tiny shapes (lost on the pale tile), and no red, green or blue circle (those are hits for "red", "green", "blue"). */
export const NEUTRAL = [
  '🟠', '🟡', '🟣', '🟤', '⚫', '🟥', '🟧', '🟨', '🟩', '🟦', '🟪', '🟫', '⬛',
  '🔶', '🔷', '🔸', '🔹', '🔺', '🔻', '💠', '🔲',
];

/** The word, then its singular: "plants" -> "plant", "batteries" -> "battery", "boxes" -> "box" ("planes" -> "plane", not "plan"). */
export function forms(word: string): string[] {
  const out = [word];
  if (word.length <= 3 || !word.endsWith('s')) return out;
  if (word.endsWith('ies') && word.length > 4) out.push(`${word.slice(0, -3)}y`);
  out.push(word.slice(0, -1));
  if (/(?:sh|ch|x|z|ss)es$/.test(word)) out.push(word.slice(0, -2));
  return out;
}

/** The emoji of the first word that has one: the subject words before the weak ones ("Water log" is about water). */
function pick(words: string[]): string | undefined {
  for (const weak of [false, true]) {
    for (const word of words) {
      if (STOP_WORDS.has(word) || isWeak(word) !== weak) continue;
      for (const form of forms(word)) {
        const glyph = lookup(form);
        if (glyph) return glyph;
      }
    }
  }
  return undefined;
}

const words = (text: unknown) => String(text ?? '').toLocaleLowerCase('en-US').split(/[^\p{L}\p{N}]+/u).filter(Boolean);

const emoji: GeneratorModule<EmojiParams> = {
  ...meta,
  render({ fields, seed, params }) {
    const h = hash32(fields.key ?? seed);
    // The owner's tags first, in their order; then the title and label from their last word to their first (the head of an English phrase comes last).
    const all = [...words(fields.tags), ...words(fields.title).reverse(), ...words(fields.label).reverse()];
    const glyph = (params.keywords ? pick(all) : undefined) ?? NEUTRAL[h % NEUTRAL.length]!;
    const pal = paletteFromHash(h, { backgroundLightness: 0.9, chroma: 0.12 });
    const body = tile(pal.background, params.shape) + `<text x="50" y="50" dy="0.35em" text-anchor="middle" font-size="56" font-family="'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif">${glyph}</text>`;
    return svgImage(svgDoc(body));
  },
};

export default emoji;
