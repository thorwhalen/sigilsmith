/** The opt-in `cvd` palette scheme (sigilsmith#29): lightness varies by hash, the default stays frozen. */
import { describe, expect, it } from 'vitest';
import { paletteFromHash } from '../src/palette.js';
import { simulateCvd } from '../src/node/preview.js';
import { renderContext } from '../src/context.js';
import { BUILTINS } from '../src/node/builtins.js';
import { cyrb128 } from '../src/hash.js';

const KEYS = Array.from({ length: 40 }, (_, i) => `item-${i}`);
const hashes = KEYS.map((k) => cyrb128(k)[0]!);

const rgba = (hex: string) => new Uint8Array([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(255));
function nearPairs(colours: string[], kind: 'deutan' | 'protan'): number {
  const px = colours.map((c) => simulateCvd(rgba(c), kind));
  let n = 0;
  for (let i = 0; i < px.length; i++)
    for (let j = i + 1; j < px.length; j++) {
      const d = Math.sqrt([0, 1, 2].reduce((s, c) => s + ((px[i]![c]! - px[j]![c]!) / 255) ** 2, 0) / 3);
      if (d < 0.05) n++;
    }
  return n;
}

describe('paletteFromHash scheme', () => {
  it('v1 is the default and is unchanged by naming it', () => {
    for (const h of hashes) expect(paletteFromHash(h, { scheme: 'v1' })).toEqual(paletteFromHash(h));
  });

  it('cvd varies lightness over three levels and keeps the hue', () => {
    const lightnesses = new Set(hashes.map((h) => paletteFromHash(h, { scheme: 'cvd' }).primary));
    expect(lightnesses.size).toBeGreaterThan(30);
    for (const h of hashes) expect(paletteFromHash(h, { scheme: 'cvd' }).hue).toBe(paletteFromHash(h).hue);
    const primaries = new Set(hashes.map((h) => Math.floor(h / 360) % 3));
    expect(primaries.size).toBe(3);
  });

  it('cvd leaves fewer near-identical pairs under deuteranopia and protanopia than v1', () => {
    const v1 = hashes.map((h) => paletteFromHash(h).primary);
    const cvd = hashes.map((h) => paletteFromHash(h, { scheme: 'cvd' }).primary);
    for (const kind of ['deutan', 'protan'] as const) expect(nearPairs(cvd, kind)).toBeLessThan(nearPairs(v1, kind));
  });
});

describe('simulateCvd', () => {
  it('keeps grey and alpha', () => {
    const grey = simulateCvd(new Uint8Array([128, 128, 128, 200]), 'deutan');
    expect(Array.from(grey)).toEqual([128, 128, 128, 200]);
  });
});

describe('generators take the scheme', () => {
  for (const ref of ['grid@1', 'rings@1', 'shapes@1']) {
    it(`${ref}: cvd changes most pictures, v1 and absent change none`, async () => {
      const b = BUILTINS.find((x) => x.manifest.ref === ref)!;
      const mod = await b.load();
      const draw = (seed: string, palette?: object) => {
        const params = { ...mod.defaults, ...(palette ? { palette } : {}) };
        const ctx = renderContext(ref, seed, { key: seed }, params, 64);
        return JSON.stringify(mod.render(ctx as never));
      };
      const seeds = ['seed-1', 'seed-2', 'seed-3', 'seed-4', 'seed-5', 'seed-6'];
      for (const sd of seeds) expect(draw(sd, { scheme: 'v1' })).toBe(draw(sd));
      expect(seeds.filter((sd) => draw(sd, { scheme: 'cvd' }) !== draw(sd)).length).toBeGreaterThan(2);
      const schema = b.paramsSchema;
      expect(schema.safeParse({ palette: { scheme: 'cvd' } }).success).toBe(true);
      expect(schema.safeParse({ palette: { scheme: 'nope' } }).success).toBe(false);
      expect(schema.safeParse({}).success).toBe(true);
    });
  }
});

describe('preview reports colour-blind distances', () => {
  it('metrics carry deutan and protan, and the scheme reaches the picture', async () => {
    const { preview } = await import('../src/node/preview.js');
    const { loadConfig } = await import('../src/node/index.js');
    const { makeProject, BASIC } = await import('./project.js');
    const items = Array.from({ length: 24 }, (_, i) => ({ id: `it_${i}`, title: `Item ${i}`, type: 'audio' }));
    const run = async (grid: object) => {
      const cfg = { ...BASIC, policy: { default: 'grid@1', rules: [] }, generators: { 'grid@1': { params: grid } } };
      const env = await preview(await loadConfig(undefined, makeProject(cfg, items)), { generators: ['grid@1'], items });
      return env.data.metrics['grid@1']!;
    };
    const base = await run({});
    const safe = await run({ palette: { scheme: 'cvd' } });
    for (const m of [base, safe]) expect(Object.keys(m.cvd!).sort()).toEqual(['deutan', 'protan']);
    expect(safe).not.toEqual(base);
    for (const m of [base, safe]) for (const k of ['deutan', 'protan'] as const) expect(m.cvd![k].minDistance).toBeGreaterThan(0);
  });
});
