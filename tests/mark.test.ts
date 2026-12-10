/**
 * The custom mark (#27, decision A): `displaySrc` is the one place a record becomes a
 * display `src`, and a user upload is only ever shown through its marked derivative.
 */
import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { adoptImage, deliver, markRecord, memoryStore, pictureRecord, storeCustom, type SigilRecord } from '../src/delivery.js';
import { createSigil } from '../src/index.js';
import { displaySrc, MARK, markCustom } from '../src/mark.js';
import { shownRecord } from '../src/react/index.js';
import { mediaArtwork } from '../src/targets/index.js';
import { baseConfig, loaders } from './fixtures.js';

/** A PNG header that reads as `w` x `h` pixels (enough for `imageInfo`). */
function png(w: number, h: number): Uint8Array {
  const b = new Uint8Array(40);
  b.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82]);
  new DataView(b.buffer).setUint32(16, w);
  new DataView(b.buffer).setUint32(20, h);
  return b;
}
const svgOf = (dataUrl: string) => decodeURIComponent(dataUrl.slice(dataUrl.indexOf(',') + 1));

describe('markCustom (mark@1)', () => {
  it('embeds the raster at its own size and draws the mark last', () => {
    const svg = markCustom(png(40, 80));
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="40" height="80" viewBox="0 0 40 80">/);
    expect(svg).toContain('href="data:image/png;base64,');
    expect(svg.indexOf('<image')).toBeLessThan(svg.indexOf('<circle'));
    expect(svg).toMatch(/<path [^>]*\/><\/svg>$/);
  });
  it('keeps the badge inside the circle inscribed in the centred square (square crops and round avatars show it)', () => {
    for (const [w, h] of [[40, 80], [120, 60], [64, 64]] as const) {
      const svg = markCustom(png(w, h));
      const [cx, cy, r] = ['cx', 'cy', 'r'].map((k) => Number(new RegExp(` ${k}="([\\d.]+)"`).exec(svg)![1]));
      const s = Math.min(w, h);
      expect(Math.hypot(cx! - w / 2, cy! - h / 2) + r!).toBeLessThanOrEqual(s / 2);
      expect(cx).toBeGreaterThan(w / 2);
      expect(cy).toBeGreaterThan(h / 2);
    }
  });
  it('falls back to a square canvas when the size cannot be read', () => {
    expect(markCustom(new Uint8Array([137, 80, 78, 71]))).toContain('viewBox="0 0 512 512"');
  });
  it('is frozen: the same bytes give the same SVG (golden)', () => {
    const svg = markCustom(png(40, 80));
    expect(markCustom(png(40, 80))).toBe(svg);
    expect(createHash('sha256').update(svg).digest('hex').slice(0, 16)).toMatchInlineSnapshot(`"101a43739306f878"`);
  });
});

describe('displaySrc, the one display choke point', () => {
  const upload: SigilRecord = { source: 'custom', contentId: 'sg_u', inputsDigest: '', url: '/files/sg_u', origin: 'upload', markedUrl: '/files/sg_u_m1', mark: MARK };
  it('shows generated and adopted images as they are', () => {
    expect(displaySrc({ source: 'generated', url: '/s/1.svg' })).toBe('/s/1.svg');
    expect(displaySrc(pictureRecord('/covers/1.jpg'))).toBe('/covers/1.jpg');
    expect(displaySrc({ source: 'custom', url: '/legacy.png' })).toBe('/legacy.png'); // no origin: not known to be an upload
    expect(displaySrc(null)).toBeUndefined();
  });
  it('shows a user upload only through its marked derivative', () => {
    expect(displaySrc(upload)).toBe('/files/sg_u_m1');
  });
  it('never shows an older upload unmarked: nothing until markRecord adds the derivative', () => {
    const b64 = Buffer.from(png(40, 80)).toString('base64');
    const old: SigilRecord = { source: 'custom', contentId: 'sg_o', inputsDigest: '', url: `data:image/png;base64,${b64}`, origin: 'upload' };
    expect(displaySrc(old)).toBeUndefined();
    expect(displaySrc({ ...old, url: '/files/sg_o' })).toBeUndefined();
  });
});

describe('the display paths go through displaySrc', () => {
  it('storeCustom stores the original and its marked derivative; an adopted copy is not marked', async () => {
    const store = memoryStore();
    const rec = await storeCustom(png(40, 80), 'image/png', { store });
    expect(rec).toMatchObject({ origin: 'upload', mark: MARK });
    expect(rec.url).toMatch(/^data:image\/png;base64,/);
    expect(svgOf(rec.markedUrl!)).toBe(markCustom(png(40, 80)));
    expect(displaySrc(rec)).toBe(rec.markedUrl);
    const fetch = vi.fn(async () => new Response(png(40, 80).buffer as ArrayBuffer, { headers: { 'content-type': 'image/png' } }));
    const adopted = await adoptImage('https://example.com/a.png', { store, fetch: fetch as unknown as typeof globalThis.fetch });
    expect(adopted.markedUrl).toBeUndefined();
    expect(displaySrc(adopted)).toBe(adopted.url);
  });
  it('deliver shows a custom upload marked', async () => {
    const sigil = createSigil({ config: baseConfig, generators: loaders });
    const rec = await storeCustom(png(40, 80), 'image/png', { store: memoryStore() });
    expect((await deliver(sigil, { id: 'x' }, { record: rec })).display).toBe(rec.markedUrl);
  });
  it('the React fallback and the lock-screen art use the marked src', async () => {
    const rec = await storeCustom(png(40, 80), 'image/png', { store: memoryStore() });
    expect(shownRecord(rec, rec.url!)).toBe(rec); // the original failing is not what is shown
    expect(shownRecord(rec, rec.markedUrl!)).toBeNull();
    const toPng = vi.fn(async () => 'data:image/png;base64,AA');
    const sigil = createSigil({ config: baseConfig, generators: loaders });
    const art = await mediaArtwork(sigil, { id: 'x' }, { record: rec, toPng, probe: false });
    expect(art).toEqual([{ src: 'data:image/png;base64,AA', sizes: '256x256', type: 'image/png' }]);
    expect(toPng).toHaveBeenCalledWith(markCustom(png(40, 80)), 256);
  });
});

describe('markRecord (uploads stored before 0.9)', () => {
  it('adds the marked derivative to an older remote upload, and leaves other records alone', async () => {
    const store = memoryStore();
    const fetch = vi.fn(async () => new Response(png(40, 80).buffer as ArrayBuffer, { headers: { 'content-type': 'image/png' } }));
    const old: SigilRecord = { source: 'custom', contentId: 'sg_o', inputsDigest: '', url: 'https://example.com/sg_o', frozen: true, origin: 'upload' };
    const marked = await markRecord(old, { store, fetch: fetch as unknown as typeof globalThis.fetch });
    expect(marked).toMatchObject({ ...old, mark: MARK });
    expect(svgOf(displaySrc(marked)!)).toBe(markCustom(png(40, 80)));
    expect(await markRecord(marked, { store, fetch: fetch as unknown as typeof globalThis.fetch })).toBe(marked);
    const adopted = pictureRecord('/covers/1.jpg')!;
    expect(await markRecord(adopted, { store })).toBe(adopted);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('reads an older upload kept as a data: URL in place, without fetching', async () => {
    const b64 = Buffer.from(png(40, 80)).toString('base64');
    const old: SigilRecord = { source: 'custom', contentId: 'sg_d', inputsDigest: '', url: `data:image/png;base64,${b64}`, origin: 'upload' };
    const fetch = vi.fn();
    const marked = await markRecord(old, { store: memoryStore(), fetch: fetch as unknown as typeof globalThis.fetch });
    expect(svgOf(displaySrc(marked)!)).toBe(markCustom(png(40, 80)));
    expect(fetch).not.toHaveBeenCalled();
  });
});
