/** `preview` draws what it can: a generator or an item it cannot draw costs a diagnostic, not the sheet. */
import { existsSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BUILTIN_BY_REF } from '../src/node/builtins.js';
import { loadConfig } from '../src/node/index.js';
import { preview } from '../src/node/preview.js';
import { BASIC, makeProject, SAMPLE_ITEMS } from './project.js';

afterEach(() => vi.restoreAllMocks());
const REFS = ['grid@1', 'minidenticons@1', 'rings@1'];

describe('preview', () => {
  it('leaves out a generator that cannot be loaded and says how to install its peer', async () => {
    vi.spyOn(BUILTIN_BY_REF['minidenticons@1']!, 'load').mockRejectedValue(new Error("Cannot find package 'minidenticons'\nRequire stack: x"));
    const env = await preview(await loadConfig(undefined, makeProject(BASIC)), { generators: REFS, items: SAMPLE_ITEMS, metricsN: 3 });
    expect(env.ok).toBe(true);
    expect(env.data.grid.generators).toEqual(['grid@1', 'rings@1']);
    expect(Object.keys(env.data.metrics)).not.toContain('minidenticons@1');
    expect(existsSync(env.data.files.html!)).toBe(true);
    const d = env.diagnostics.filter((x) => x.code === 'SGS0304');
    expect(d).toHaveLength(1);
    expect(d[0]).toMatchObject({ severity: 'warning', message: "cannot load `minidenticons@1`: Cannot find package 'minidenticons'", fix: { commands: ['npm i -E minidenticons@4.2.1'] } });
  });

  it('leaves the cell of an item without a key empty and reports the item once', async () => {
    const keyless = { title: 'No id' };
    const config = { ...BASIC, key: { field: 'id', onMissing: 'throw' } };
    const env = await preview(await loadConfig(undefined, makeProject(config)), { generators: ['grid@1', 'rings@1'], items: [SAMPLE_ITEMS[0]!, keyless], metricsN: 3 });
    expect(env.data.grid.generators).toEqual(['grid@1', 'rings@1']);
    const d = env.diagnostics.filter((x) => x.where && 'item' in x.where);
    expect(d).toHaveLength(1);
    expect(d[0]).toMatchObject({ code: 'SGS0203', severity: 'warning', where: { item: keyless, generators: ['grid@1', 'rings@1'] } });
    const html = readFileSync(env.data.files.html!, 'utf8');
    expect(html.match(/<td><\/td>/g)).toHaveLength(4); // two generators, light and dark
    expect(html).not.toContain('utf-8,"');
  });

  it('gives no metrics for a generator that drew fewer than two items', async () => {
    const config = { ...BASIC, key: { field: 'slug', onMissing: 'throw' } };
    const items = Array.from({ length: 25 }, (_, i) => (i ? { id: `${i}` } : { id: '0', slug: 'only-one' }));
    const env = await preview(await loadConfig(undefined, makeProject(config)), { generators: ['grid@1'], items });
    expect(env.ok).toBe(true);
    expect(env.data.metricsOn).toBe('samples');
    expect(env.data.metrics).toEqual({});
  });

  it('is an error when nothing at all could be drawn', async () => {
    vi.spyOn(BUILTIN_BY_REF['minidenticons@1']!, 'load').mockRejectedValue(new Error('not installed'));
    const env = await preview(await loadConfig(undefined, makeProject(BASIC)), { generators: ['minidenticons@1'], items: SAMPLE_ITEMS, metricsN: 3 });
    expect(env.ok).toBe(false);
    expect(env.diagnostics).toEqual([expect.objectContaining({ code: 'SGS0304', severity: 'error' })]);
  });
});
