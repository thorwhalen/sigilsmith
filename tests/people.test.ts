/** `people@1` (illustrated busts), `buildings@1` (groups as buildings) and the `identity` operation that assigns them. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import buildings, { BUILDINGS_CHANNELS, memberCount, signText, sizeClass } from '../src/extras/buildings/v1.js';
import objects, { OBJECTS, OBJECTS_CHANNELS, objectFor } from '../src/extras/objects/v1.js';
import people, { PEOPLE_CHANNELS } from '../src/extras/people/v1.js';
import { sha256Hex } from '../src/hash.js';
import { capacity, formatCode, parseCode, setReport } from '../src/identity/index.js';
import { runOperation } from '../src/node/operations.js';
import { makeProject } from './project.js';

async function render(module: typeof people | typeof buildings | typeof objects, fields: Record<string, string>, params: Record<string, unknown> = {}): Promise<string> {
  const img = await module.render({ fields: { key: 'k', ...fields }, seed: fields.key ?? 'k', hash: 0, rng: () => 0, palette: undefined as never, params: { ...module.defaults, ...params } as never, size: 64 });
  if (img.type !== 'svg') throw new Error('expected svg');
  return img.svg;
}
const draw = (fields: Record<string, string>, detail: 1 | 2 | 3 = 1) => render(people, fields, { detail });

/** Write a missing golden file only with UPDATE_GOLDEN (never for a released major). */
function matchGolden(name: string, value: unknown) {
  const file = new URL(`./golden/${name}.json`, import.meta.url);
  if (process.env.UPDATE_GOLDEN && (!existsSync(file) || process.env.UPDATE_GOLDEN === name)) writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
  if (!existsSync(file)) throw new Error(`missing golden file tests/golden/${name}.json; write it deliberately with UPDATE_GOLDEN=1`);
  expect(value).toEqual(JSON.parse(readFileSync(file, 'utf8')));
}
async function matrix(module: typeof people | typeof buildings | typeof objects, cases: Array<[Record<string, string>, Record<string, unknown>]>) {
  return { cases, hashes: await Promise.all(cases.map(async ([f, p]) => sha256Hex(await render(module, f, p)))) };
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
  it('reads groups given as a JSON list (how an array field arrives) like a comma list', async () => {
    expect(await draw({ group: 'blue', also: '["gold","green"]' })).toBe(await draw({ group: 'blue', also: 'gold,green' }));
  });
  it('hashes a group named like an Object property onto the palette, like any other name', async () => {
    for (const g of ['constructor', '__proto__', 'toString']) {
      const svg = await draw({ group: g, also: 'toString,valueOf' });
      expect(svg).not.toMatch(/function|\[object/);
      expect(await render(buildings, { group: g })).not.toMatch(/function|\[object/);
    }
  });
  it('gives every drawing its own clip id', async () => {
    const id = (svg: string) => /clipPath id="([^"]+)"/.exec(svg)![1];
    expect(id(await draw({ key: 'a' }))).not.toBe(id(await draw({ key: 'b' })));
  });
  it('freezes every slot at every tier (tests/golden/people-v1-matrix.json)', async () => {
    const hairs = ['crop', 'bob', 'afro', 'long', 'bun', 'bald', 'beanie', 'quiff', 'ponytail', 'headwrap'];
    const colours = ['black', 'brown', 'copper', 'blond', 'silver'];
    const tops = ['navy', 'periwinkle', 'olive', 'plum', 'chocolate', 'khaki', 'cream', 'sky'];
    const plates = ['blue', 'gold', 'green', 'pink', 'yellow', 'purple', 'all', 'none', 'team-x'];
    const accessories = ['none', 'headphones', 'earrings', 'bowtie'];
    const roles = ['', 'star', 'shield', 'diamond'];
    const cases: Array<[Record<string, string>, Record<string, unknown>]> = [];
    let i = 0;
    for (const hair of hairs)
      for (const detail of [1, 2, 3]) {
        const identity = `hair=${hair};hairColour=${colours[i % 5]};top=${tops[i % 8]};beard=${i % 3 ? 'none' : 'full'};glasses=${i % 2 ? 'bold' : 'none'};face=${['oval', 'round', 'square'][i % 3]};skin=s${(i % 8) + 1};accessory=${accessories[i % 4]}`;
        cases.push([{ key: `m${i}`, identity, group: plates[i % 9]!, also: ['', 'gold', 'green,pink', 'blue,gold,green,pink,purple'][i % 4]!, role: roles[i % 4]! }, { detail, emptyPlate: i % 5 ? 'neutral' : 'none' }]);
        i++;
      }
    matchGolden('people-v1-matrix', await matrix(people, cases));
  });
  it('declares a channel table the identity tools can read', () => {
    expect(PEOPLE_CHANNELS.filter((c) => c.role === 'identity').map((c) => c.name)).toEqual(['hair', 'hairColour', 'top', 'beard', 'glasses', 'face', 'skin', 'accessory']);
    const code = formatCode({ hair: 'bob', hairColour: 'black' }, PEOPLE_CHANNELS);
    expect(parseCode(code)).toEqual({ hair: 'bob', hairColour: 'black' });
  });
});

describe('buildings@1', () => {
  it('sizes a group by its members: house, shop, office, tower', () => {
    const p = { shopFrom: 5, officeFrom: 10, towerFrom: 30 };
    expect([1, 5, 10, 29, 30, 200].map((m) => sizeClass(m, p))).toEqual([
      { cls: 'house', floors: 1 }, { cls: 'shop', floors: 1 }, { cls: 'office', floors: 2 }, { cls: 'office', floors: 4 }, { cls: 'tower', floors: 5 }, { cls: 'tower', floors: 9 },
    ]);
    expect([undefined, '7', ' 12 ', '1e3', '-5', '["a","b","c"]', 'a, b', 'x'].map((v) => memberCount(v))).toEqual([1, 7, 12, 1000, 1, 3, 2, 1]);
    expect(sizeClass(7, { shopFrom: 5, officeFrom: 10, towerFrom: 5 }).cls).toBe('shop');
  });
  it('shortens a sign by whole words or initials, never mid-word when it can help it', () => {
    expect(signText('Research Lab', 10)).toBe('RESEARCH');
    expect(signText('Research Lab', 4)).toBe('RL');
    expect(signText('Ops', 4)).toBe('OPS');
    expect(signText('Studio', 4)).toBe('STUD');
    expect(signText('Supercalifragilistic', 10)).toBe('SUPERCALIF');
  });
  it('escapes the name and draws the sign only from detail 2', async () => {
    const t1 = await render(buildings, { name: 'R&D <x>', members: '3' }, { detail: 1 });
    expect(t1).not.toContain('<text');
    const t3 = await render(buildings, { name: 'R&D <x>', members: '3' }, { detail: 3 });
    expect(t3).toContain('R&amp;D &lt;X&gt;');
    expect(t3).not.toContain('<x>');
  });
  it('drops characters XML forbids and cut surrogate pairs from the sign', async () => {
    const svg = await render(buildings, { name: 'a\u0000b\u0007c\uD83D', members: '3' }, { detail: 3 });
    expect(svg).toContain('>ABC</text>');
  });
  it('puts the group colour on the plate and a shade of it on the roof', async () => {
    const svg = await render(buildings, { group: 'green', members: '2', identity: 'roof=classic' });
    expect(svg).toContain('fill="#009059"');
    expect(svg).toContain('#006d36');
  });
  it('freezes every class, roof, wall, width and extra at every tier (tests/golden/buildings-v1-matrix.json)', async () => {
    const walls = ['cream', 'sand', 'stone', 'brick', 'slate', 'sage'];
    const cases: Array<[Record<string, string>, Record<string, unknown>]> = [];
    let i = 0;
    for (const members of ['1', '6', '12', '20', '29', '31', '120'])
      for (const roof of ['classic', 'modern', 'fancy'])
        for (const detail of [1, 2, 3]) {
          const identity = `roof=${roof};wall=${walls[i % 6]};width=${['narrow', 'medium', 'wide'][i % 3]};extra=${['none', 'flag', 'tree', 'lamp'][i % 4]}`;
          cases.push([{ key: `g${i}`, identity, group: ['blue', 'gold', 'green', 'pink', 'yellow', 'purple', 'none', 'team-y'][i % 8]!, members, name: ['Ops', 'Research Lab', 'R&D', ''][i % 4]! }, { detail, emptyPlate: i % 7 ? 'neutral' : 'none' }]);
          i++;
        }
    cases.push([{ key: 'p', members: '12' }, { detail: 1, shopFrom: 2, officeFrom: 3, towerFrom: 4 }]);
    matchGolden('buildings-v1-matrix', await matrix(buildings, cases));
  });
  it('declares identity channels first', () => {
    const roles = BUILDINGS_CHANNELS.map((c) => c.role);
    expect(roles.lastIndexOf('identity')).toBeLessThan(roles.indexOf('encode'));
    const p = PEOPLE_CHANNELS.map((c) => c.role);
    expect(p.lastIndexOf('identity')).toBeLessThan(p.indexOf('encode'));
  });
});

describe('objects@1', () => {
  it('chooses an object from a tool kind: object names first, then listed words in order, with simple endings', () => {
    const table: Array<[string, string | undefined]> = [
      ['search_docs', 'magnifier'], ['sendEmail', 'envelope'], ['Web fetcher', 'globe'], ['queries', 'magnifier'], ['cron-schedule', 'clock'], ['globe', 'globe'], ['writes notes', 'pen'], ['deploying', 'gear'],
      ['writing', 'pen'], ['writer', 'pen'], ['scheduler', 'clock'], ['scheduling', 'clock'], ['scheduled', 'clock'], ['stored', 'database'], ['storing', 'database'], ['saved', 'database'], ['caching', 'database'], ['browsing', 'magnifier'],
      ['planner', 'bulb'], ['planning', 'bulb'], ['scanner', 'magnifier'], ['debugger', 'wrench'], ['chatting', 'chat'], ['messaging', 'chat'], ['noted', 'pen'], ['jobs', 'gear'], ['urls', 'globe'], ['dbs', 'database'], ['pens', 'pen'],
      ['read_email', 'envelope'], ['readEmail', 'envelope'], ['search_book', 'book'], ['data-viz', 'chart'], ['run-sql', 'database'],
      ['booking', undefined], ['booked', undefined], ['booking-api', undefined], ['tool', undefined], ['api', undefined], ['run', undefined], ['frobnicate', undefined], ['', undefined],
    ];
    expect(table.map(([k]) => [k, objectFor(k)])).toEqual(table);
  });
  it('draws no shadow without a plate', async () => {
    expect(await render(objects, { group: 'none' }, { detail: 2, emptyPlate: 'none' })).not.toContain('opacity=".18"');
    expect(await render(objects, { group: 'blue' }, { detail: 2 })).toContain('opacity=".18"');
  });
  it('draws the owner colour on a rounded-square plate, neutral or nothing without one', async () => {
    expect(await render(objects, { group: 'green', identity: 'object=book' })).toContain('fill="#009059"');
    expect(await render(objects, { group: 'none' })).toContain('#E6E9EF');
    expect(await render(objects, { group: 'none' }, { emptyPlate: 'none' })).not.toContain('#E6E9EF');
    const proto = await render(objects, { group: 'constructor', identity: 'object=book' });
    expect(proto).not.toContain('undefined');
  });
  it('shows the tag only from detail 2', async () => {
    const id = 'object=gear;body=sky;tilt=upright;tag=star';
    expect(await render(objects, { identity: id }, { detail: 1 })).not.toContain('#FFD23F');
    expect(await render(objects, { identity: id }, { detail: 2 })).toContain('#FFD23F');
    expect(await render(objects, { identity: 'object=gear;tag=heart' }, { detail: 2 })).toContain('#FF5C8A');
  });
  it('freezes every object, body, tilt and tag at every tier (tests/golden/objects-v1-matrix.json)', async () => {
    const bodies = ['tomato', 'amber', 'sky', 'plum', 'snow', 'ink'];
    const cases: Array<[Record<string, string>, Record<string, unknown>]> = [];
    let i = 0;
    for (const object of OBJECTS)
      for (const tilt of ['upright', 'left', 'right'])
        for (const detail of [1, 2, 3]) {
          const identity = `object=${object};body=${bodies[i % 6]};tilt=${tilt};tag=${['none', 'dot', 'star', 'heart'][i % 4]}`;
          cases.push([{ key: `t${i}`, identity, group: ['blue', 'gold', 'green', 'pink', 'yellow', 'purple', 'none', 'team-y'][i % 8]! }, { detail, emptyPlate: i % 7 ? 'neutral' : 'none' }]);
          i++;
        }
    cases.push([{ key: 'free' }, { detail: 2 }]);
    matchGolden('objects-v1-matrix', await matrix(objects, cases));
  });
  it('declares identity channels first', () => {
    const roles = OBJECTS_CHANNELS.map((c) => c.role);
    expect(roles.lastIndexOf('identity')).toBeLessThan(roles.indexOf('encode'));
  });
  it('lets a tool kind choose the object, keeps it on rerun, and shares group colours with people', async () => {
    const dir = makeProject({}, [{ id: 'a', groups: ['lab'] }, { id: 'b', groups: ['ops'] }]);
    await runOperation('identity', { items: 'items.json', write: true }, { cwd: dir });
    const tools = [{ id: 'grep', kind: 'search', owner: 'ops' }, { id: 'mailer', kind: 'send_email', owner: 'lab' }, { id: 'cron', kind: 'schedule' }, { id: 'odd', kind: 'frobnicate', owner: 'design' }, ...Array.from({ length: 8 }, (_, i) => ({ id: `s${i}`, kind: 'search', owner: 'ops' }))];
    writeFileSync(join(dir, 'tools.json'), JSON.stringify(tools));
    // At 24 px a fixed object leaves body and tilt: about 3 tools per kind keep 2 clear differences, so 9 search tools are flagged as crowded.
    const small = await runOperation('identity', { items: 'tools.json', generator: 'objects@1' }, { cwd: dir });
    expect(small.diagnostics.map((d: { code: string }) => d.code)).toContain('SGS0905');
    // From 48 px the tag counts too: about 12 per kind.
    const env = await runOperation('identity', { items: 'tools.json', generator: 'objects@1', atPx: 48, write: true }, { cwd: dir });
    expect(env.ok).toBe(true);
    const by = Object.fromEntries(env.data.items.map((x: { key: string; fields: Record<string, string> }) => [x.key, x.fields]));
    expect(parseCode(by.grep.identity).object).toBe('magnifier');
    expect(parseCode(by.mailer.identity).object).toBe('envelope');
    expect(parseCode(by.cron.identity).object).toBe('clock');
    expect([by.grep.group, by.mailer.group, by.cron.group, by.odd.group]).toEqual(['gold', 'blue', 'none', 'green']);
    expect(env.diagnostics.map((d: { code: string }) => d.code)).toContain('SGS0910');
    // Nine search tools: all magnifiers, and pairwise distinct at 48 px.
    const mags = env.data.items.filter((x: { key: string }) => x.key === 'grep' || x.key.startsWith('s')).map((x: { fields: { identity: string } }) => x.fields.identity);
    expect(new Set(mags).size).toBe(9);
    expect(env.data.items.every((x: { ok: boolean }) => x.ok)).toBe(true);
    // A rerun with a new kind keeps the stored identity: kinds choose only for newcomers.
    writeFileSync(join(dir, 'tools.json'), JSON.stringify([{ id: 'grep', kind: 'mail', owner: 'ops' }]));
    const again = await runOperation('identity', { items: 'tools.json', generator: 'objects@1', atPx: 48 }, { cwd: dir });
    expect(again.data.items[0].fields.identity).toBe(by.grep.identity);
  });
});

describe('identity seams', () => {
  it('drops fixed values that are not identity levels, so the registry still reads back', async () => {
    const { assignIdentities, emptyRegistry, readRegistry } = await import('../src/identity/registry.js');
    const { OBJECTS_KIND } = await import('../src/extras/objects/kind.js');
    const { GROUPS } = await import('../src/extras/_shared/groups.js');
    const bad = { ...OBJECTS_KIND, fixedOf: () => ({ object: 'Magnifier', nope: 'x' }) };
    const res = assignIdentities(emptyRegistry(), [{ id: 't' }], 'objects@1', bad, { palette: GROUPS });
    expect(res.problems.map((p) => p.code)).toEqual(['SGS0911', 'SGS0911']);
    expect(readRegistry(JSON.parse(JSON.stringify(res.registry)), { palette: GROUPS, channelsOf: () => OBJECTS_KIND.channels }).registry).toBeDefined();
  });
  it('reads an owner only from text or a number, and warns on a kind that is not text', async () => {
    const { OBJECTS_KIND } = await import('../src/extras/objects/kind.js');
    const o = { keyField: 'id' };
    expect([{ owner: { a: 1 } }, { owner: true }, { owner: ['', 'b'] }, { owner: 7 }].map((it) => OBJECTS_KIND.groupsOf(it, o).groups)).toEqual([[], [], ['b'], ['7']]);
    const warned: string[] = [];
    expect(OBJECTS_KIND.fixedOf!({ kind: ['search'] }, {}, (p) => warned.push(p.code))).toEqual({ object: 'magnifier' });
    expect(OBJECTS_KIND.fixedOf!({ kind: 42 }, {}, (p) => warned.push(p.code))).toEqual({});
    expect(warned).toEqual(['SGS0910']);
  });
  it('keeps clean() dropping noncharacters and lone surrogates (shared by released generators)', async () => {
    const { clean } = await import('../src/extras/_shared/sticker.js');
    expect(clean('a\uFFFEb\uFFFFc\uD800d\u0007')).toBe('abcd');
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
    expect(Object.keys(reg.entries['people@1'])).toHaveLength(60);
  });
  it('never puts an identity colour close to the item group colour', async () => {
    const dir = makeProject({}, items);
    const env = await runOperation('identity', { items: 'items.json' }, { cwd: dir });
    const list = env.data.items.map((x: { fields: { identity: string } }) => parseCode(x.fields.identity));
    expect(setReport(list, PEOPLE_CHANNELS, { atPx: 24 }).identicalCount).toBe(0);
  });
  it('gives group colours first seen first, not sorted', async () => {
    const dir = makeProject({}, [{ id: 'a', groups: ['zeta'] }, { id: 'b', groups: ['alpha'] }]);
    const env = await runOperation('identity', { items: 'items.json' }, { cwd: dir });
    expect(env.data.groups).toEqual({ zeta: 'blue', alpha: 'gold' });
  });
  it('treats keys and group names like any other, whatever they are called', async () => {
    const dir = makeProject({}, [{ id: 'constructor', groups: ['__proto__'] }, { id: 'toString', groups: ['constructor'] }, { id: '__proto__', groups: ['x'] }]);
    const env = await runOperation('identity', { items: 'items.json', write: true }, { cwd: dir });
    expect(env.data.items.map((x: { isNew: boolean; fields: { identity: string; group: string } }) => [x.isNew, typeof x.fields.identity, x.fields.group])).toEqual([[true, 'string', 'blue'], [true, 'string', 'gold'], [true, 'string', 'green']]);
    const again = await runOperation('identity', { items: 'items.json' }, { cwd: dir });
    expect(again.data.items.map((x: { isNew: boolean }) => x.isNew)).toEqual([false, false, false]);
    expect(again.data.items.map((x: { fields: unknown }) => x.fields)).toEqual(env.data.items.map((x: { fields: unknown }) => x.fields));
  });
  it('gives "all" only to a member of every known group, counting the registry', async () => {
    const dir = makeProject({}, [{ id: 'a', groups: ['lab'] }, { id: 'b', groups: ['ops'] }, { id: 'c', groups: ['studio'] }]);
    await runOperation('identity', { items: 'items.json', write: true }, { cwd: dir });
    writeFileSync(join(dir, 'items.json'), JSON.stringify([{ id: 'n', groups: ['ops', 'lab', 'lab'] }, { id: 'e', groups: ['lab', 'ops', 'studio'] }]));
    const env = await runOperation('identity', { items: 'items.json' }, { cwd: dir });
    expect(env.data.items.map((x: { fields: { group: string } }) => x.fields.group)).toEqual(['gold', 'all']);
  });
  it('with homeField, takes the plate from the home and gives a homeless member every group as an arc', async () => {
    const dir = makeProject({}, [{ id: 'lead', home: 'ops', groups: ['lab', 'ops'] }, { id: 'shared', groups: ['lab', 'ops'] }, { id: 'x', groups: ['studio'] }]);
    const env = await runOperation('identity', { items: 'items.json', homeField: 'home' }, { cwd: dir });
    const f = env.data.items.map((x: { fields: { group: string; groups: string } }) => [x.fields.group, x.fields.groups]);
    expect(env.data.groups).toEqual({ ops: 'blue', lab: 'gold', studio: 'green' });
    expect(f).toEqual([['blue', 'gold'], ['none', 'gold,blue'], ['none', 'green']]);
  });
  it('keeps a crowded flag across reruns', async () => {
    const many = Array.from({ length: 40 }, (_, i) => ({ id: `p${i}` }));
    const dir = makeProject({}, many);
    const env = await runOperation('identity', { items: 'items.json', minSalientDiffs: 4, atPx: 16, write: true }, { cwd: dir });
    const crowded = env.data.items.filter((x: { ok: boolean }) => !x.ok).map((x: { key: string }) => x.key);
    expect(crowded.length).toBeGreaterThan(0);
    const again = await runOperation('identity', { items: 'items.json', minSalientDiffs: 4, atPx: 16 }, { cwd: dir });
    expect(again.data.items.filter((x: { ok: boolean }) => !x.ok).map((x: { key: string }) => x.key)).toEqual(crowded);
    expect(again.diagnostics.filter((d: { code: string }) => d.code === 'SGS0905')).toHaveLength(crowded.length);
    expect(again.data.report.items).toBe(40);
  });
  it('shares group colours between people and buildings through one registry', async () => {
    const dir = makeProject({}, [{ id: 'a', groups: ['lab', 'ops'] }, { id: 'b', groups: ['ops'] }]);
    await runOperation('identity', { items: 'items.json', write: true }, { cwd: dir });
    writeFileSync(join(dir, 'teams.json'), JSON.stringify([{ id: 'ops', members: 2 }, { id: 'lab', members: 1 }, { id: 'data', members: 40 }]));
    const env = await runOperation('identity', { items: 'teams.json', generator: 'buildings@1', write: true }, { cwd: dir });
    expect(env.data.items.map((x: { fields: { group: string } }) => x.fields.group)).toEqual(['gold', 'blue', 'green']);
    const reg = JSON.parse(readFileSync(join(dir, 'sigilsmith.identities.json'), 'utf8'));
    expect(Object.keys(reg.entries)).toEqual(['people@1', 'buildings@1']);
    expect(reg.groups).toEqual({ lab: 'blue', ops: 'gold', data: 'green' });
  });
  it('refuses a malformed registry with a reason', async () => {
    const dir = makeProject({}, [{ id: 'a' }]);
    for (const bad of ['{"assigner":"maximin@1","groups":{},"entries":null}', '{"assigner":"maximin@1","groups":{},"entries":{"people@1":{"a":{"identity":"group=blue","probe":0}}}}', '[1,2]', '{"assigner":"maximin@1","groups":{"g":"teal"},"entries":{}}', '{"assigner":"maximin@1","groups":{},"entries":{"people@1":{"a":{"identity":"hair=zzz","probe":0}}}}', '{"assigner":"other@1","groups":{},"entries":{}}']) {
      writeFileSync(join(dir, 'sigilsmith.identities.json'), bad);
      const env = await runOperation('identity', { items: 'items.json' }, { cwd: dir });
      expect(env.ok).toBe(false);
      expect(env.diagnostics[0]?.code).toBe('SGS0902');
    }
  });
  it('warns about an unknown role and a duplicate key', async () => {
    const dir = makeProject({}, [{ id: 'a', role: 'boss' }, { id: 'a' }]);
    const env = await runOperation('identity', { items: 'items.json' }, { cwd: dir });
    expect(env.diagnostics.map((d: { code: string }) => d.code).sort()).toEqual(['SGS0904', 'SGS0908']);
    expect(env.data.items[0].fields.role).toBeUndefined();
  });
  it('keeps entries for a generator it does not know, with a warning', async () => {
    const dir = makeProject({}, [{ id: 'a' }]);
    writeFileSync(join(dir, 'sigilsmith.identities.json'), JSON.stringify({ assigner: 'maximin@1', groups: {}, entries: { 'objects@9': { hammer: { identity: 'x=y', probe: 0 } } } }));
    const env = await runOperation('identity', { items: 'items.json', write: true }, { cwd: dir });
    expect(env.ok).toBe(true);
    expect(env.diagnostics.map((d: { code: string }) => d.code)).toContain('SGS0909');
    expect(JSON.parse(readFileSync(join(dir, 'sigilsmith.identities.json'), 'utf8')).entries['objects@9']).toEqual({ hammer: { identity: 'x=y', probe: 0 } });
  });
  it('takes the items inline too (MCP clients hold them)', async () => {
    const dir = makeProject({}, []);
    const env = await runOperation('identity', { items: [{ id: 'a', groups: ['x'] }] }, { cwd: dir });
    expect(env.data.items[0].fields.group).toBe('blue');
  });
  it('assigns in the browser too, as a pure function of the registry', async () => {
    const { assignIdentities, emptyRegistry } = await import('../src/identity/registry.js');
    const { PEOPLE_KIND } = await import('../src/extras/people/kind.js');
    const { GROUPS } = await import('../src/extras/_shared/groups.js');
    const r0 = emptyRegistry();
    const r1 = assignIdentities(r0, [{ id: 'a', groups: ['x'] }], 'people@1', PEOPLE_KIND, { palette: GROUPS });
    expect(Object.keys(r0.entries)).toEqual([]);
    const r2 = assignIdentities(r1.registry, [{ id: 'a', groups: ['x'] }, { id: 'b', groups: ['y'] }], 'people@1', PEOPLE_KIND, { palette: GROUPS });
    expect(r2.items[0]!.fields).toEqual(r1.items[0]!.fields);
    expect(r2.items[1]!.isNew).toBe(true);
  });
  it('refuses a generator with no channel table, whatever it is called', async () => {
    const dir = makeProject({}, [{ id: 'a' }]);
    for (const generator of ['constructor', '__proto__']) {
      const env = await runOperation('identity', { items: 'items.json', generator }, { cwd: dir });
      expect(env.diagnostics[0]?.code).toBe('SGS0901');
    }
  });
  it('refuses a generator with no channel table', async () => {
    const dir = makeProject({}, items);
    const env = await runOperation('identity', { items: 'items.json', generator: 'grid@1' }, { cwd: dir });
    expect(env.ok).toBe(false);
    expect(env.diagnostics[0]?.code).toBe('SGS0901');
  });
});
