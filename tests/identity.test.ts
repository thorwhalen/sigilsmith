/** `sigilsmith/identity`: colour difference, channel distance, maximin assignment, set reports, capacity. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { assign, assignAll, capacity, candidate, channelDistance, formatCode, distance, salientDiffs, setReport, worstCaseDeltaE, type Channel, type Params } from '../src/identity/index.js';

const HAIR_COLOURS = ['#1f1a17', '#5a3a22', '#a8642c', '#e3c16f', '#b8b8b8', '#c2452d'];
const TOPS = ['#2f6fdf', '#e0533d', '#2c9a5b', '#f2b134', '#7a4fc9', '#1d2b3a', '#ec6fa8', '#8b5a2b'];
const SKIN = ['#f6d3b3', '#e8b48f', '#c98e62', '#a06a43', '#6e452b', '#3f2a1d'];

/** A 24-32 px people space as in the face-perception report's capacity table. */
const PEOPLE: Channel[] = [
  { name: 'hair', kind: 'category', levels: ['bald', 'buzz', 'crop', 'bob', 'long', 'curly', 'afro', 'bun', 'mohawk', 'cap'], role: 'identity', weight: 5 },
  { name: 'hairColour', kind: 'colour', levels: HAIR_COLOURS, role: 'identity', weight: 3 },
  { name: 'top', kind: 'colour', levels: TOPS, role: 'identity', weight: 3 },
  { name: 'skin', kind: 'colour', levels: SKIN, role: 'identity', weight: 1 },
  { name: 'facialHair', kind: 'category', levels: ['none', 'beard'], role: 'identity', weight: 2 },
  { name: 'glasses', kind: 'category', levels: ['none', 'bold'], role: 'identity', weight: 2 },
  { name: 'face', kind: 'category', levels: ['round', 'long'], role: 'identity', weight: 1, minPx: 32 },
  { name: 'eyes', kind: 'category', levels: ['dot', 'almond', 'wide'], role: 'identity', weight: 1, minPx: 96 },
  { name: 'scarf', kind: 'colour', levels: ['#0072b2', '#e69f00', '#009e73', '#cc79a7', '#56b4e9', '#d55e00', '#000000'], role: 'encode', weight: 4 },
  { name: 'also', kind: 'set', levels: ['g1', 'g2', 'g3', 'g4'], role: 'encode', weight: 1 },
];

describe('colour', () => {
  it('ΔEOK is zero for equal colours and large for black and white', () => {
    expect(worstCaseDeltaE('#336699', '#336699')).toBe(0);
    expect(worstCaseDeltaE('#000000', '#ffffff')).toBeGreaterThan(0.99);
  });
  it('red and green of equal lightness collapse for a deuteranope', () => {
    const normalOnly = worstCaseDeltaE('#d0402a', '#3c9a3c', ['normal']);
    const withCvd = worstCaseDeltaE('#d0402a', '#3c9a3c');
    expect(withCvd).toBeLessThan(normalOnly / 2);
  });
  it('rejects a malformed colour', () => {
    expect(() => worstCaseDeltaE('#12', '#000000')).toThrow(/rrggbb/);
  });
});

describe('distance', () => {
  const a: Params = { hair: 'bob', hairColour: HAIR_COLOURS[0]!, top: TOPS[0]!, skin: SKIN[0]!, facialHair: 'none', glasses: 'none', face: 'round', eyes: 'dot', scarf: '#0072b2', also: [] };
  it('is 0 to itself and counts identity channels only by default', () => {
    expect(distance(a, a, PEOPLE)).toBe(0);
    expect(distance(a, { ...a, scarf: '#e69f00' }, PEOPLE)).toBe(0);
    expect(distance(a, { ...a, scarf: '#e69f00' }, PEOPLE, { roles: ['encode'] })).toBeGreaterThan(0);
  });
  it('ignores channels unreadable at the size asked', () => {
    expect(distance(a, { ...a, eyes: 'wide' }, PEOPLE, { atPx: 32 })).toBe(0);
    expect(distance(a, { ...a, eyes: 'wide' }, PEOPLE, { atPx: 128 })).toBeGreaterThan(0);
  });
  it('set channels use Jaccard distance', () => {
    const also = PEOPLE.find((c) => c.name === 'also')!;
    expect(channelDistance(also, ['g1', 'g2'], ['g2', 'g3'])).toBeCloseTo(2 / 3);
    expect(channelDistance(also, [], [])).toBe(0);
  });
  it('counts clearly different salient channels', () => {
    expect(salientDiffs(a, { ...a, hair: 'afro', glasses: 'bold' }, PEOPLE)).toBe(2);
  });
});

describe('assign', () => {
  it('is deterministic and keeps fixed channels', () => {
    const fixed = { scarf: '#009e73' };
    const x = assign('agent-1', PEOPLE, { fixed });
    expect(assign('agent-1', PEOPLE, { fixed })).toEqual(x);
    expect(x.params.scarf).toBe('#009e73');
    expect(x.ok).toBe(true);
    expect(x.params).toEqual(candidate('agent-1', x.probe, PEOPLE, fixed));
  });
  it('fixing a channel does not change the draws of the others', () => {
    const free = candidate('k', 0, PEOPLE);
    const pinned = candidate('k', 0, PEOPLE, { scarf: '#000000' });
    expect({ ...pinned, scarf: free.scarf }).toEqual(free);
  });
  it('moves past a candidate too close to an existing identity', () => {
    const first = candidate('k', 0, PEOPLE);
    const a = assign('k', PEOPLE, { peers: [first] });
    expect(a.probe).toBeGreaterThan(0);
    expect(a.nearest!.salientDiffs).toBeGreaterThanOrEqual(2);
  });
  it('keeps a population far more distinct than hashing does, and never changes earlier items', () => {
    const keys = Array.from({ length: 300 }, (_, i) => `agent-${i}`);
    const hashed = keys.map((k) => candidate(k, 0, PEOPLE));
    const assigned = assignAll(keys.map((key) => ({ key })), PEOPLE, { atPx: 32 });
    const list = keys.map((k) => assigned.get(k)!.params);
    const opts = { atPx: 32 };
    const h = setReport(hashed, PEOPLE, opts);
    const s = setReport(list, PEOPLE, opts);
    expect(s.nearDuplicateCount).toBeLessThan(h.nearDuplicateCount / 10);
    expect(s.identicalCount).toBe(0);
    // Adding items later leaves the first ones as they were.
    const more = assignAll([...keys, 'agent-new'].map((key) => ({ key })), PEOPLE, { atPx: 32 });
    for (const k of keys) expect(more.get(k)!.params).toEqual(assigned.get(k)!.params);
  }, 120_000);
  it('says so when the space is crowded', () => {
    const tiny: Channel[] = [{ name: 'c', kind: 'category', levels: ['a', 'b'], role: 'identity', weight: 1 }];
    const res = assignAll(['x', 'y', 'z'].map((key) => ({ key })), tiny, { minSalientDiffs: 1 });
    expect([...res.values()].some((a) => !a.ok)).toBe(true);
  });
});

describe('capacity', () => {
  it('reproduces the face-perception report estimate at 24-32 px', () => {
    // Report: silhouette 10 × hair colour 6 × skin 3 × facial hair 2 × glasses 2 × face 2 = 1,440 combinations; ~347 identical pairs among 1,000.
    const space: Channel[] = [
      { name: 'hair', kind: 'category', levels: Array.from({ length: 10 }, (_, i) => `h${i}`), role: 'identity', weight: 5 },
      { name: 'hairColour', kind: 'category', levels: Array.from({ length: 6 }, (_, i) => `c${i}`), role: 'identity', weight: 3 },
      { name: 'skin', kind: 'category', levels: ['light', 'mid', 'dark'], role: 'identity', weight: 1 },
      { name: 'facialHair', kind: 'category', levels: ['none', 'beard'], role: 'identity', weight: 2 },
      { name: 'glasses', kind: 'category', levels: ['none', 'bold'], role: 'identity', weight: 2 },
      { name: 'face', kind: 'category', levels: ['round', 'long'], role: 'identity', weight: 1 },
    ];
    const c = capacity(space, 1000, { salientShare: 0 });
    expect(c.combinations).toBe(1440);
    expect(Math.round(c.expectedIdenticalPairs)).toBe(347);
    expect(c.maxDistinct).toBe(144);
    expect(c.fits).toBe(false);
    const withTop = capacity([...space, { name: 'top', kind: 'category', levels: Array.from({ length: 8 }, (_, i) => `t${i}`), role: 'identity', weight: 3 }], 1000, { salientShare: 0 });
    expect(withTop.maxDistinct).toBe(1152);
    expect(withTop.fits).toBe(true);
  });
});

describe('frozen candidate sequence (maximin@1)', () => {
  it('draws the same candidates as when released (tests/golden/identity-candidates-v1.json)', async () => {
    const { PEOPLE_CHANNELS } = await import('../src/extras/people/meta.js');
    const { BUILDINGS_CHANNELS } = await import('../src/extras/buildings/meta.js');
    const synthetic: Channel[] = [
      { name: 'a', kind: 'category', levels: ['x', 'y', 'z'], role: 'identity', weight: 1 },
      { name: 's', kind: 'set', levels: ['p', 'q'], role: 'identity', weight: 1 },
      { name: 'b', kind: 'ordinal', levels: ['1', '2', '3', '4'], role: 'identity', weight: 1, prior: [1, 2, 3, 4] },
    ];
    const tables = { synthetic, people: PEOPLE_CHANNELS.filter((c) => c.role === 'identity'), buildings: BUILDINGS_CHANNELS.filter((c) => c.role === 'identity') };
    const value = Object.fromEntries(Object.entries(tables).map(([name, ch]) => [name, ['agent-1', 'team-ops', 'é'].map((k) => [0, 1, 7, 63].map((p) => formatCode(candidate(k, p, ch), ch)))]));
    const file = new URL('./golden/identity-candidates-v1.json', import.meta.url);
    if (process.env.UPDATE_GOLDEN && !existsSync(file)) writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
    expect(value).toEqual(JSON.parse(readFileSync(file, 'utf8')));
  });
});
