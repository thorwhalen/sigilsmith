/**
 * `displaySrc` is the one display choke point (#27): every path that shows a stored
 * record reads it, so the custom mark can later land in that one function.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { deliver, displaySrc, memoryStore, pictureRecord, storeCustom } from '../src/delivery.js';
import { createSigil } from '../src/index.js';
import { displaySrc as fromReact, shownRecord } from '../src/react/index.js';
import { baseConfig, loaders } from './fixtures.js';

describe('displaySrc', () => {
  it('gives the record url (unchanged behaviour), or undefined', () => {
    expect(displaySrc({ source: 'generated', url: '/s/1.svg' })).toBe('/s/1.svg');
    expect(displaySrc(pictureRecord('/covers/1.jpg'))).toBe('/covers/1.jpg');
    expect(displaySrc({ source: 'custom' })).toBeUndefined();
    expect(displaySrc(null)).toBeUndefined();
    expect(fromReact).toBe(displaySrc);
  });
  it('deliver and the React fallback show what displaySrc gives', async () => {
    const rec = await storeCustom(new Uint8Array([137, 80, 78, 71]), 'image/png', { store: memoryStore() });
    const sigil = createSigil({ config: baseConfig, generators: loaders });
    expect((await deliver(sigil, { id: 'x' }, { record: rec })).display).toBe(displaySrc(rec));
    expect(shownRecord(rec, displaySrc(rec)!)).toBeNull();
  });
  it('no display path in src/ reads record.url directly', () => {
    const paths = ['src/delivery.ts', 'src/react/index.tsx', 'src/targets/index.ts'];
    for (const p of paths) {
      const t = readFileSync(p, 'utf8');
      expect(t, p).not.toMatch(/\b(o\.record|opts\.record|shown|art)\.url\b/);
    }
  });
});
