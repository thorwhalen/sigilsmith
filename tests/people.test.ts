/** `people@1` (illustrated busts) and the `identity` operation that assigns them. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import people, { PEOPLE_CHANNELS } from '../src/extras/people/v1.js';
import { capacity, formatCode, parseCode, setReport } from '../src/identity/index.js';
import { runOperation } from '../src/node/operations.js';
import { makeProject } from './project.js';

async function draw(fields: Record<string, string>, detail: 1 | 2 | 3 = 1): Promise<string> {
  const img = await people.render({ fields: { key: 'k', ...fields }, seed: fields.key ?? 'k', hash: 0, rng: () => 0, palette: undefined as never, params: { detail, emptyPlate: 'neutral' }, size: 64 });
  if (img.type !== 'svg') throw new Error('expected svg');
  return img.svg;
}

describe('people@1', () => {
  it('draws a stable face from the key alone, and honours an identity code', async () => {
    const a = await draw({ key: 'agent-1' });
    expect(await draw({ key: 'agent-1' })).toBe(a);
    expect(await draw({ key: 'agent-2' })).not.toBe(a);
    const coded = await draw({ key: 'agent-1', identity: 'hair=afro;hairColour=copper;top=sky;skin=s4;face=round;beard=none;glasses=bold' });
    expect(coded).toContain('#C0622E'); // copper hair
    expect(coded).toContain('#7EBFD0'); // sky top
  });
  it('puts the group on the plate, other groups on rim arcs, and "all" on a ring of every colour', async () => {
    const blue = await draw({ group: 'blue' });
    expect(blue).toContain('fill="#4A4AE0"');
    const withOthers = await draw({ group: 'blue', also: 'gold,green,pink,purple' });
    expect((withOthers.match(/stroke-width="4.2"/g) ?? []).length).toBe(3); // tier 1 shows 3 arcs
    expect((((await draw({ group: 'blue', also: 'gold,green,pink,purple' }, 2)).match(/stroke-width="4.2"/g)) ?? []).length).toBe(4);
    const all = await draw({ group: 'all' });
    expect((all.match(/stroke-width="4.2"/g) ?? []).length).toBe(6);
    expect(all).toContain('#E6E9EF');
  });
  it('gives dark skin light features so eyes and glasses keep their contrast', async () => {
    const dark = await draw({ identity: 'skin=s8;glasses=bold;hair=crop' });
    expect(dark).toContain('stroke="#F3EAD8"');
    const light = await draw({ identity: 'skin=s1;glasses=bold;hair=crop' });
    expect(light).not.toContain('stroke="#F3EAD8"');
  });
  it('draws more detail at higher tiers and stays small', async () => {
    const t1 = await draw({ key: 'x', group: 'gold' }, 1);
    const t3 = await draw({ key: 'x', group: 'gold' }, 3);
    expect(t3.length).toBeGreaterThan(t1.length);
    expect(t1.length).toBeLessThan(6000);
  });
  it('holds more than 1,000 clearly distinct people from 48 px', () => {
    const identity = PEOPLE_CHANNELS.filter((c) => c.role === 'identity');
    expect(capacity(identity, 1000, { atPx: 64 }).fits).toBe(true);
    expect(capacity(identity, 1000, { atPx: 24 }).fits).toBe(false);
  });
  it('declares a channel table the identity tools can read', () => {
    expect(PEOPLE_CHANNELS.filter((c) => c.role === 'identity').map((c) => c.name)).toEqual(['hair', 'hairColour', 'top', 'beard', 'glasses', 'face', 'skin', 'accessory']);
    const code = formatCode({ hair: 'bob', hairColour: 'black' }, PEOPLE_CHANNELS);
    expect(parseCode(code)).toEqual({ hair: 'bob', hairColour: 'black' });
  });
});

describe('identity operation', () => {
  const items = Array.from({ length: 60 }, (_, i) => ({ id: `a${i}`, groups: i === 0 ? ['lab', 'ops', 'studio'] : [['lab', 'ops', 'studio'][i % 3]!, ...(i % 5 === 0 ? ['ops'] : [])], ...(i % 4 === 0 ? { role: 'star' } : {}) }));
  it('assigns distinct identities, group colours and the all treatment, and keeps them on rerun', async () => {
    const dir = makeProject({}, items);
    const env = await runOperation('identity', { items: 'items.json', write: true }, { cwd: dir });
    expect(env.ok).toBe(true);
    const d = env.data;
    expect(d.groups).toEqual({ lab: 'blue', ops: 'gold', studio: 'green' });
    expect(d.items[0].fields.group).toBe('all');
    expect(d.items[1].fields.group).toBe('gold');
    expect(d.items[5].fields.groups).toBe('gold');
    expect(d.report.nearDuplicateCount).toBe(0);
    expect(existsSync(join(dir, 'sigilsmith.identities.json'))).toBe(true);
    // A new item and a new group later: no face and no group colour changes. Meaning may:
    // the first item is no longer in every group.
    writeFileSync(join(dir, 'items.json'), JSON.stringify([...items, { id: 'new', groups: ['data'] }]));
    const again = await runOperation('identity', { items: 'items.json' }, { cwd: dir });
    for (let i = 0; i < items.length; i++) expect(again.data.items[i].fields.identity).toBe(d.items[i].fields.identity);
    for (const g of ['lab', 'ops', 'studio']) expect(again.data.groups[g]).toBe(d.groups[g]);
    expect(again.data.items[0].fields.group).toBe('blue');
    expect(again.data.groups.data).toBe('pink');
    expect(again.data.items.at(-1).isNew).toBe(true);
    const reg = JSON.parse(readFileSync(join(dir, 'sigilsmith.identities.json'), 'utf8'));
    expect(reg.assigner).toBe('maximin@1');
    expect(Object.keys(reg.entries)).toHaveLength(60);
  });
  it('never puts an identity colour close to the item group colour', async () => {
    const dir = makeProject({}, items);
    const env = await runOperation('identity', { items: 'items.json' }, { cwd: dir });
    const list = env.data.items.map((x: { fields: { identity: string } }) => parseCode(x.fields.identity));
    expect(setReport(list, PEOPLE_CHANNELS, { atPx: 24 }).identicalCount).toBe(0);
  });
  it('refuses a generator with no channel table', async () => {
    const dir = makeProject({}, items);
    const env = await runOperation('identity', { items: 'items.json', generator: 'grid@1' }, { cwd: dir });
    expect(env.ok).toBe(false);
    expect(env.diagnostics[0]?.code).toBe('SGS0901');
  });
});
