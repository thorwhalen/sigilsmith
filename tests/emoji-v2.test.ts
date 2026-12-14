/** `emoji@2`: everyday titles find an emoji, and a miss draws a neutral shape (sigilsmith#37). */
import { describe, expect, it } from 'vitest';
import emoji, { NEUTRAL } from '../src/generators/emoji/v2.js';
import v1 from '../src/generators/emoji/v1.js';

const SEED = 'seed-1';

function glyphOf(label: string, extra: Record<string, string> = {}, params = {}, mod = emoji): string {
  const out = mod.render({ fields: { label, ...extra }, seed: SEED, params: { shape: 'rounded', keywords: true, ...params } } as never);
  const svg = typeof out === 'string' ? out : (out as { svg?: string; markup?: string }).svg ?? JSON.stringify(out);
  return /<text[^>]*>([^<]*)<\/text>/.exec(svg)![1]!;
}

const TITLES: Array<[string, string]> = [
  ['Log water', '💧'], ['log my water intake', '💧'], ['Water the plants', '🪴'], ['Should I walk?', '🚶'], ['Log food', '🍽️'],
  ['Tea timer', '⏲️'], ['Take a walk', '🚶'], ['Go for a run', '🏃'], ['Morning run', '🏃'], ['Sleep log', '📝'], ['Sleep', '😴'], ['Call mom', '📞'],
  ['Pay bills', '🧾'], ['Pay rent', '💳'], ['Buy groceries', '🛒'], ['Clean the kitchen', '🍳'], ['Clean up', '🧹'], ['Team meeting', '🤝'], ['Email Sam', '✉️'],
  ['Read a book', '📖'], ['Write report', '📊'], ['Take medicine', '💊'], ['Brush teeth', '🦷'], ['Gym day', '🏋️'], ['Meditate', '🧘'],
  ['Cook dinner', '🍽️'], ['Coffee break', '☕'], ['Ocean Drive', '🚗'], ['Birthday', '🎂'], ['Track habits', '🔁'], ['Budget', '💰'],
  ['Photos', '📷'], ['Plan the trip', '🧳'], ['Fix the bike', '🚲'], ['Do laundry', '🧺'], ['Take out trash', '🗑️'], ['Vitamins', '💊'],
];

describe('emoji@2 keywords', () => {
  it.each(TITLES)('%s -> %s', (label, expected) => {
    expect(glyphOf(label)).toBe(expected);
  });

  it('stems plurals', () => {
    expect(glyphOf('Plants')).toBe('🪴');
    expect(glyphOf('Batteries')).toBe('🔋');
  });

  it('tags come first', () => {
    expect(glyphOf('Water the plants', { tags: 'walk' })).toBe('🚶');
  });

  it('a miss draws a neutral shape, never an animal or an object', () => {
    for (const label of ['Zqxv', 'Quarterly synergy', 'asdf', '']) expect(NEUTRAL).toContain(glyphOf(label));
    expect(NEUTRAL).toContain(glyphOf('Water', {}, { keywords: false }));
  });

  it('function words never pick', () => {
    expect(NEUTRAL).toContain(glyphOf('Should I do it up'));
  });

  it('is deterministic and keeps emoji@1 as it was', () => {
    expect(glyphOf('Log water')).toBe(glyphOf('Log water'));
    expect(glyphOf('Log water', {}, {}, v1)).not.toBe('💧'); // the miss that sparked emoji@2
  });
});
