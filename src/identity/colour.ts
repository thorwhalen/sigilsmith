/**
 * Colour difference for identity channels: sRGB hex to OKLab, colour-vision-deficiency
 * simulation, and the worst-case difference across normal and simulated vision.
 *
 * Pure and dependency-free, so it runs in the browser and in Node. OKLab follows
 * Ottosson (2020); the dichromat matrices are Machado, Oliveira and Fernandes (2009) at
 * severity 1.0, applied in linear sRGB. See
 * `docs/research/illustrated-identity/visual-encoding-and-distinctness.md`.
 */

export type Vision = 'normal' | 'deutan' | 'protan' | 'tritan';
export type Oklab = readonly [number, number, number];
type Rgb = [number, number, number];

/** Machado et al. 2009, severity 1.0, linear sRGB to linear sRGB. */
const CVD: Record<Exclude<Vision, 'normal'>, readonly number[]> = {
  protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.146602, 0.004733, 0.691367, 0.3039],
};

/** The visions a colour difference is checked under by default: the common dichromacies. */
export const DEFAULT_VISIONS: readonly Vision[] = ['normal', 'deutan', 'protan'];

function hexToLinear(hex: string): Rgb {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) throw new Error(`not a #rrggbb colour: ${hex}`);
  const ch = (i: number) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return [ch(0), ch(2), ch(4)];
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

function simulate(rgb: Rgb, vision: Vision): Rgb {
  if (vision === 'normal') return rgb;
  const m = CVD[vision];
  const [r, g, b] = rgb;
  return [clamp01(m[0]! * r + m[1]! * g + m[2]! * b), clamp01(m[3]! * r + m[4]! * g + m[5]! * b), clamp01(m[6]! * r + m[7]! * g + m[8]! * b)];
}

function linearToOklab([r, g, b]: Rgb): Oklab {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** OKLab of a `#rrggbb` colour as seen with the given vision. */
export function oklab(hex: string, vision: Vision = 'normal'): Oklab {
  return linearToOklab(simulate(hexToLinear(hex), vision));
}

/** Euclidean distance in OKLab (ΔEOK); about 0.02 is a just-noticeable difference for large patches. */
export function deltaEOK(a: Oklab, b: Oklab): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** The smallest ΔEOK between two colours across `visions`: how close they look to the viewer who confuses them most. */
export function worstCaseDeltaE(a: string, b: string, visions: readonly Vision[] = DEFAULT_VISIONS): number {
  let worst = Infinity;
  for (const v of visions) worst = Math.min(worst, deltaEOK(oklab(a, v), oklab(b, v)));
  return worst;
}
