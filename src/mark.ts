/**
 * The custom mark: what a user-uploaded image looks like wherever it is shown.
 *
 * `displaySrc(record)` is the one place a record becomes a display `src`: `deliver`,
 * the React adapter and the targets all go through it. For a user upload
 * (`source: 'custom'`, `origin: 'upload'`) it returns the marked derivative, never the
 * original: `storeCustom` stores both, and keeps the derivative's URL as `markedUrl`;
 * `markRecord` adds it to an upload stored before 0.9.
 * An app's own pictures (`origin: 'adopted'`, from `pictureRecord` and `adoptImage`) and
 * generated images are shown as they are (issue #27, decision A).
 *
 * `markCustom(bytes)` makes the derivative: an SVG that embeds the raster as a data URI
 * (an `<img>` cannot load external files from inside an SVG) and draws the mark last, a
 * small round badge with an upload arrow, inside the circle inscribed in the image's
 * centred square, so a square crop or a round avatar still shows it. There is no option,
 * config key or settings dial that turns it off. Threat model: whoever holds the
 * original file can still show it unmarked; the mark means that no path of this package
 * shows an upload without it.
 *
 * Frozen: `mark@1`'s output for given bytes never changes. A new look is `mark@2`, and
 * records say which mark they carry (`mark`).
 */
import { imageInfo } from './image-info.js';
import { n } from './svg.js';

/** The mark a record's derivative carries. */
export type MarkVersion = 'mark@1';
export const MARK: MarkVersion = 'mark@1';

/** The record fields the display path reads (a `SigilRecord` fits). */
export interface DisplayRecord {
  source: 'generated' | 'custom';
  url?: string;
  origin?: 'upload' | 'adopted';
  markedUrl?: string;
}

/** Whether a record's image must be shown marked: a user upload. */
export function needsMark(record: DisplayRecord | null | undefined): boolean {
  return record?.source === 'custom' && record.origin === 'upload';
}

/** Side of the canvas when the raster's size cannot be read (an SVG upload, an unknown format). */
const FALLBACK_SIDE = 512;

function base64(data: Uint8Array): string {
  let s = '';
  for (let i = 0; i < data.length; i += 0x8000) s += String.fromCharCode(...data.subarray(i, i + 0x8000));
  return btoa(s);
}

/**
 * The marked derivative of an image (`mark@1`): an SVG string embedding `data` and the
 * mark drawn over it. `mime` names the bytes when they are not a raster we can read
 * (an SVG upload stored with `allowSvg`).
 */
export function markCustom(data: Uint8Array, mime = 'image/png'): string {
  const info = imageInfo(data);
  const w = info?.width ?? FALLBACK_SIDE;
  const h = info?.height ?? FALLBACK_SIDE;
  const s = Math.min(w, h);
  // The badge sits on the diagonal of the centred square, inside its inscribed circle.
  const r = 0.12 * s;
  const off = (0.5 * s - r - 0.02 * s) / Math.SQRT2;
  const cx = w / 2 + off;
  const cy = h / 2 + off;
  const href = `data:${info?.mime ?? mime};base64,${base64(data)}`;
  const arrow = `M${n(cx)} ${n(cy + 0.45 * r)}V${n(cy - 0.42 * r)}M${n(cx - 0.38 * r)} ${n(cy - 0.06 * r)}L${n(cx)} ${n(cy - 0.44 * r)}L${n(cx + 0.38 * r)} ${n(cy - 0.06 * r)}`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
    '<title>Custom image</title>' +
    `<image width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet" href="${href}"/>` +
    `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="#ffffff" stroke="#1f2937" stroke-width="${n(0.16 * r)}"/>` +
    `<path d="${arrow}" fill="none" stroke="#1f2937" stroke-width="${n(0.18 * r)}" stroke-linecap="round" stroke-linejoin="round"/>` +
    '</svg>'
  );
}

/**
 * The `src` to show for a record: the one choke point between a stored record and an
 * `<img>`. Generated and adopted images: their `url`. A user upload: its marked
 * derivative (`markedUrl`), never its original. An upload stored before 0.9 has none
 * yet and gives `undefined` (the app shows the generated sigil) until `markRecord` (in
 * `sigilsmith/delivery`) adds one. Kept small: the React adapter and the targets import
 * it without the marking code.
 */
export function displaySrc(record: DisplayRecord | null | undefined): string | undefined {
  if (!record) return undefined;
  return needsMark(record) ? record.markedUrl : record.url;
}
