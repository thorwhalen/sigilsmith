/**
 * `sigilsmith/identity`: how different a set of illustrated identities looks, and how to
 * give a new item an identity that stays clear of the existing ones.
 *
 * A generator that draws from slots (hair, hair colour, scarf colour...) declares its
 * **channels**: each with a kind, its levels, a role (`identity`: who this is; `encode`:
 * what it means, such as a group) and a weight (how much it shows). From that:
 *
 * - `distance(a, b)`: a Gower-style weighted mean of per-channel differences in [0, 1];
 *   colour channels use the worst case of ΔEOK across normal and simulated
 *   colour-blind vision.
 * - `salientDiffs(a, b)`: how many salient channels clearly differ. Two items are
 *   near-duplicates when fewer than `minSalientDiffs` (default 2) differ.
 * - `assign(...)`: maximin assignment. Meaningful channels come fixed from the item's
 *   attributes; the rest are tried from a seeded sequence of candidates, and the first
 *   candidate that keeps its distance from every existing item wins. The caller persists
 *   the result, so adding items never changes the existing ones.
 * - `setReport(...)` and `capacity(...)`: the minimum distance, near-duplicate pairs,
 *   and whether the space can hold the population at all.
 *
 * Pure and dependency-free (browser and Node). The research behind the defaults is in
 * `docs/research/illustrated-identity/` (face perception: identity rides on few large
 * features at small sizes; visual encoding: the distance and the algorithm).
 *
 * Registries (`registry.ts`, re-exported here): `assignIdentities` assigns for a whole
 * population against a registry value, as a pure function; the `identity` command is its
 * file adapter.
 *
 * Extraction candidate: nothing here names sigilsmith (maximin categorical assignment,
 * colour-blind-aware OKLab distance, Singleton capacity). It stays a module until a second
 * consumer appears; an extraction must carry `src/hash.ts` with it, since `maximin@1` is
 * frozen against its seeded RNG.
 */
import { seededRng } from '../hash.js';
import { DEFAULT_VISIONS, worstCaseDeltaE, type Vision } from './colour.js';

export { deltaEOK, oklab, worstCaseDeltaE, DEFAULT_VISIONS, type Oklab, type Vision } from './colour.js';

/** The name and version of the assignment rule; persisted with each assignment. */
export const ASSIGNER = 'maximin@1';

export type ChannelKind = 'colour' | 'category' | 'ordinal' | 'set';

export interface Channel {
  /** The param this channel sets (`hair`, `hairColour`, `scarf`). */
  name: string;
  kind: ChannelKind;
  /** The values it can take (names). For `set`, the possible members. */
  levels: readonly string[];
  /** For `colour`: the `#rrggbb` of each level, in order. Default: the levels are themselves hex. */
  colours?: readonly string[];
  /** `identity`: who the item is (never changes once assigned). `encode`: what it means (may change with the item's groups). */
  role: 'identity' | 'encode';
  /** How much the channel shows, relative to the others (a large colour area weighs more than an earring). */
  weight: number;
  /** Smallest rendered size (px) at which the channel is still readable; it does not count below that. Default 0. */
  minPx?: number;
  /** For `category`: pairwise dissimilarity in [0, 1] by level index (e.g. 1 − silhouette IoU). Default: 1 when different. */
  dissimilarity?: readonly (readonly number[])[];
  /** Relative frequency of each level when sampled. Default: uniform. */
  prior?: readonly number[];
}

/** One item's choice per channel: a level, or for `set` channels a list of levels. */
export type Params = Readonly<Record<string, string | readonly string[]>>;

export interface DistanceOptions {
  /** Count only channels readable at this size. Default: all. */
  atPx?: number;
  /** Which roles count. Default `['identity']`: meaning can change, identity must hold on its own. */
  roles?: readonly Channel['role'][];
  /** ΔEOK at which two colours count as fully different. Default 0.1 (large areas). */
  colourTau?: number;
  visions?: readonly Vision[];
}

export interface SalientOptions extends DistanceOptions {
  /** A channel is salient when its weight is at least this share of the counted total. Default 0.05. */
  salientShare?: number;
  /** A salient channel "clearly differs" at or above this per-channel difference. Default 0.5. */
  clearDiff?: number;
}

const DEFAULTS = { colourTau: 0.1, salientShare: 0.05, clearDiff: 0.5, roles: ['identity'] as const };

function counted(channels: readonly Channel[], o: DistanceOptions): Channel[] {
  const roles = o.roles ?? DEFAULTS.roles;
  return channels.filter((c) => roles.includes(c.role) && (o.atPx === undefined || (c.minPx ?? 0) <= o.atPx) && c.weight > 0);
}

function asList(v: string | readonly string[] | undefined): readonly string[] {
  return v === undefined ? [] : typeof v === 'string' ? [v] : v;
}

/** Difference on one channel, in [0, 1]. */
export function channelDistance(c: Channel, x: Params[string] | undefined, y: Params[string] | undefined, o: DistanceOptions = {}): number {
  if (c.kind === 'set') {
    const a = new Set(asList(x));
    const b = new Set(asList(y));
    const union = new Set([...a, ...b]).size;
    if (union === 0) return 0;
    let inter = 0;
    for (const v of a) if (b.has(v)) inter++;
    return 1 - inter / union;
  }
  const xs = typeof x === 'string' ? x : undefined;
  const ys = typeof y === 'string' ? y : undefined;
  if (xs === ys) return 0;
  if (xs === undefined || ys === undefined) return 1;
  const i = c.levels.indexOf(xs);
  const j = c.levels.indexOf(ys);
  if (c.kind === 'colour') {
    if (i >= 0 && j >= 0) return levelMatrix(c, o)[i]![j]!;
    if (!/^#?[0-9a-fA-F]{3,6}$/.test(xs) || !/^#?[0-9a-fA-F]{3,6}$/.test(ys)) return 1;
    return Math.min(1, worstCaseDeltaE(xs, ys, o.visions ?? DEFAULT_VISIONS) / (o.colourTau ?? DEFAULTS.colourTau));
  }
  if (i < 0 || j < 0) return 1;
  if (c.kind === 'ordinal') return c.levels.length < 2 ? 0 : Math.abs(i - j) / (c.levels.length - 1);
  return c.dissimilarity?.[i]?.[j] ?? 1;
}

// Colour differences per level pair, computed once per channel and options.
const MATRICES = new WeakMap<Channel, Map<string, number[][]>>();
function levelMatrix(c: Channel, o: DistanceOptions): number[][] {
  const tau = o.colourTau ?? DEFAULTS.colourTau;
  const visions = o.visions ?? DEFAULT_VISIONS;
  const id = `${tau}|${visions.join(',')}`;
  let byOpts = MATRICES.get(c);
  if (!byOpts) MATRICES.set(c, (byOpts = new Map()));
  let m = byOpts.get(id);
  if (!m) {
    const hex = c.colours ?? c.levels;
    m = hex.map((a, i) => hex.map((b, j) => (i === j ? 0 : Math.min(1, worstCaseDeltaE(a, b, visions) / tau))));
    byOpts.set(id, m);
  }
  return m;
}

/** Weighted mean of per-channel differences over the counted channels, in [0, 1]. */
export function distance(a: Params, b: Params, channels: readonly Channel[], o: DistanceOptions = {}): number {
  return compare(a, b, prepare(channels, o)).distance;
}

/** The channels that count as salient under `o`. */
export function salientChannels(channels: readonly Channel[], o: SalientOptions = {}): Channel[] {
  const cs = counted(channels, o);
  const total = cs.reduce((s, c) => s + c.weight, 0);
  const share = o.salientShare ?? DEFAULTS.salientShare;
  return cs.filter((c) => c.weight >= share * total);
}

/** How many salient channels clearly differ between `a` and `b`. */
export function salientDiffs(a: Params, b: Params, channels: readonly Channel[], o: SalientOptions = {}): number {
  return compare(a, b, prepare(channels, o)).salientDiffs;
}

type Diff = (x: Params[string] | undefined, y: Params[string] | undefined) => number;

interface Prepared {
  /** Counted channels, each with a precomputed comparator (level index lookup and difference matrix). */
  counted: { name: string; weight: number; salient: boolean; diff: Diff }[];
  total: number;
  clear: number;
}

function comparator(c: Channel, o: DistanceOptions): Diff {
  if (c.kind === 'set') return (x, y) => channelDistance(c, x, y, o);
  const index = new Map(c.levels.map((l, i) => [l, i]));
  const m: readonly (readonly number[])[] | undefined =
    c.kind === 'colour' ? levelMatrix(c, o)
    : c.kind === 'ordinal' ? c.levels.map((_, i) => c.levels.map((__, j) => (c.levels.length < 2 ? 0 : Math.abs(i - j) / (c.levels.length - 1))))
    : c.dissimilarity;
  return (x, y) => {
    if (x === y) return 0;
    const i = typeof x === 'string' ? index.get(x) : undefined;
    const j = typeof y === 'string' ? index.get(y) : undefined;
    if (i === undefined || j === undefined) return channelDistance(c, x, y, o);
    return m ? (m[i]?.[j] ?? 1) : 1;
  };
}

function prepare(channels: readonly Channel[], o: SalientOptions): Prepared {
  const cs = counted(channels, o);
  const salient = new Set(salientChannels(channels, o));
  return {
    counted: cs.map((c) => ({ name: c.name, weight: c.weight, salient: salient.has(c), diff: comparator(c, o) })),
    total: cs.reduce((s, c) => s + c.weight, 0),
    clear: o.clearDiff ?? DEFAULTS.clearDiff,
  };
}

function compare(a: Params, b: Params, p: Prepared): { distance: number; salientDiffs: number } {
  let num = 0;
  let s = 0;
  for (const c of p.counted) {
    const d = c.diff(a[c.name], b[c.name]);
    num += c.weight * d;
    if (d >= p.clear && c.salient) s++;
  }
  return { distance: p.total === 0 ? 0 : num / p.total, salientDiffs: s };
}

function pick(c: Channel, rng: () => number): string {
  const p = c.prior;
  if (!p || p.length !== c.levels.length) return c.levels[Math.floor(rng() * c.levels.length)]!;
  const total = p.reduce((s, x) => s + x, 0);
  let r = rng() * total;
  for (let i = 0; i < p.length; i++) if ((r -= p[i]!) < 0) return c.levels[i]!;
  return c.levels[c.levels.length - 1]!;
}

/** The `probe`-th candidate for `key`: `fixed` as given, every other non-set channel drawn from a seeded sequence. */
export function candidate(key: string, probe: number, channels: readonly Channel[], fixed: Params = {}): Params {
  const rng = seededRng(`${ASSIGNER}\u0000${key}\u0000${probe}`);
  const out: Record<string, string | readonly string[]> = {};
  for (const c of channels) {
    // Draw for every channel, even fixed ones, so fixing a channel never shifts the others' draws.
    const drawn = c.kind === 'set' ? [] : pick(c, rng);
    out[c.name] = fixed[c.name] ?? drawn;
  }
  return out;
}

export interface AssignOptions extends SalientOptions {
  /** Channels given by the item's meaning (its groups, its role); never changed by the search. */
  fixed?: Params;
  /** Identities already given out (persisted); the new one keeps its distance from all of them. */
  peers?: readonly Params[];
  /** Candidates tried before settling for the best. Default 64. */
  probes?: number;
  /** Salient channels that must clearly differ from every peer. Default 2. */
  minSalientDiffs?: number;
  /** Smallest `distance` allowed to any peer. Default 0 (only the salient count decides). */
  minDistance?: number;
  /** Rejects a candidate on its own (e.g. a top colour too close to the item's group colour). */
  accept?: (candidate: Params) => boolean;
}

export interface Nearest {
  /** Index into `peers`. */
  index: number;
  distance: number;
  salientDiffs: number;
}

export interface Assignment {
  params: Params;
  /** Which candidate won; with `key`, `ASSIGNER` and the same `fixed` it reproduces `params`. */
  probe: number;
  assigner: typeof ASSIGNER;
  /** True when the thresholds were met; false when the space is crowded and this is the best found. */
  ok: boolean;
  /** The closest existing identity, if any. */
  nearest?: Nearest;
}

/** Nearer means fewer clearly different salient channels, then a smaller distance. */
function nearer(a: Nearest, b: Nearest): boolean {
  return a.salientDiffs < b.salientDiffs || (a.salientDiffs === b.salientDiffs && a.distance < b.distance);
}

/** The nearest peer of `p`; stops early once `stop` says the rest cannot matter. */
function nearestOf(p: Params, peers: readonly Params[], prep: Prepared, stop?: (n: Nearest) => boolean): Nearest | undefined {
  let best: Nearest | undefined;
  for (let i = 0; i < peers.length; i++) {
    const { distance: d, salientDiffs: s } = compare(p, peers[i]!, prep);
    const here = { index: i, distance: d, salientDiffs: s };
    if (!best || nearer(here, best)) {
      best = here;
      if (stop?.(best)) return best;
    }
  }
  return best;
}

/**
 * Give `key` an identity that stays clear of `peers`: try seeded candidates in order and
 * take the first whose nearest peer differs in at least `minSalientDiffs` salient channels
 * (and is at least `minDistance` away); if none of `probes` does, take the best seen and
 * report `ok: false`. Deterministic: same key, channels, fixed and peers give the same result.
 */
export function assign(key: string, channels: readonly Channel[], o: AssignOptions = {}): Assignment {
  const peers = o.peers ?? [];
  const probes = Math.max(1, o.probes ?? 64);
  const minS = o.minSalientDiffs ?? 2;
  const minD = o.minDistance ?? 0;
  const prep = prepare(channels, o);
  let best: { params: Params; probe: number; nearest?: Nearest } | undefined;
  for (let probe = 0; probe < probes; probe++) {
    const params = candidate(key, probe, channels, o.fixed);
    if (o.accept && !o.accept(params)) continue;
    // Stop scanning once this candidate both fails and cannot beat the best failure so far.
    const fails = (n: Nearest) => n.salientDiffs < minS || n.distance < minD;
    const nearest = nearestOf(params, peers, prep, (n) => fails(n) && !!best?.nearest && !nearer(best.nearest, n));
    if (!nearest || !fails(nearest)) return { params, probe, assigner: ASSIGNER, ok: true, ...(nearest ? { nearest } : {}) };
    if (!best || !best.nearest || nearer(best.nearest, nearest)) best = { params, probe, nearest };
  }
  if (!best) {
    // Every candidate was rejected by `accept`: fall back to the first, flagged.
    const params = candidate(key, 0, channels, o.fixed);
    return { params, probe: 0, assigner: ASSIGNER, ok: false };
  }
  return { params: best.params, probe: best.probe, assigner: ASSIGNER, ok: false, ...(best.nearest ? { nearest: best.nearest } : {}) };
}

/**
 * Assign a whole population in order (keys sorted for reproducibility unless `keepOrder`),
 * each new item kept clear of `existing` and of those assigned before it.
 */
export function assignAll(
  items: readonly { key: string; fixed?: Params }[],
  channels: readonly Channel[],
  o: Omit<AssignOptions, 'fixed' | 'peers'> & { existing?: readonly Params[]; keepOrder?: boolean } = {},
): Map<string, Assignment> {
  const order = o.keepOrder ? [...items] : [...items].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  const peers: Params[] = [...(o.existing ?? [])];
  const out = new Map<string, Assignment>();
  for (const it of order) {
    const a = assign(it.key, channels, { ...o, ...(it.fixed ? { fixed: it.fixed } : {}), peers });
    out.set(it.key, a);
    peers.push(a.params);
  }
  return out;
}

export interface PairReport {
  a: number;
  b: number;
  distance: number;
  salientDiffs: number;
}

export interface SetReport {
  items: number;
  minDistance: number;
  medianDistance: number;
  /** Pairs differing in fewer than `minSalientDiffs` salient channels, closest first (at most `maxPairs`). */
  nearDuplicates: PairReport[];
  nearDuplicateCount: number;
  /** Pairs identical on every counted channel. */
  identicalCount: number;
}

/** Pairwise distinctness of a set of identities. O(n²): fine for a few thousand. */
export function setReport(list: readonly Params[], channels: readonly Channel[], o: SalientOptions & { minSalientDiffs?: number; maxPairs?: number } = {}): SetReport {
  const minS = o.minSalientDiffs ?? 2;
  const ds: number[] = [];
  const near: PairReport[] = [];
  let identical = 0;
  const prep = prepare(channels, o);
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      const { distance: d, salientDiffs: s } = compare(list[i]!, list[j]!, prep);
      ds.push(d);
      if (d === 0) identical++;
      if (s < minS) near.push({ a: i, b: j, distance: d, salientDiffs: s });
    }
  ds.sort((x, y) => x - y);
  near.sort((x, y) => x.salientDiffs - y.salientDiffs || x.distance - y.distance);
  const r = (x: number) => Math.round(x * 1000) / 1000;
  return {
    items: list.length,
    minDistance: r(ds[0] ?? 0),
    medianDistance: r(ds[Math.floor(ds.length / 2)] ?? 0),
    nearDuplicates: near.slice(0, o.maxPairs ?? 20).map((p) => ({ ...p, distance: r(p.distance) })),
    nearDuplicateCount: near.length,
    identicalCount: identical,
  };
}

export interface Capacity {
  /** Salient channels at this size and their level counts. */
  channels: { name: string; levels: number }[];
  /** Distinct combinations of the salient channels. */
  combinations: number;
  /** Upper bound on items that can pairwise differ in `minSalientDiffs` salient channels (Singleton bound, mixed alphabets). */
  maxDistinct: number;
  /** Expected pairs, among `population` uniformly hashed items, that differ in fewer than `minSalientDiffs` salient channels. */
  expectedNearPairs: number;
  /** Expected pairs identical on every salient channel, among `population` uniformly hashed items. */
  expectedIdenticalPairs: number;
  population: number;
  /** False when even assignment cannot keep `population` items apart. */
  fits: boolean;
}

/**
 * Whether the salient sub-space can hold `population` items at `minSalientDiffs`, and
 * what plain hashing would cost (birthday estimates). Assumes uniform levels and no
 * interaction between channels, so it is an optimistic bound.
 */
export function capacity(channels: readonly Channel[], population: number, o: SalientOptions & { minSalientDiffs?: number } = {}): Capacity {
  const cs = salientChannels(channels, o).filter((c) => c.kind !== 'set');
  const q = cs.map((c) => Math.max(1, c.levels.length));
  const d = o.minSalientDiffs ?? 2;
  const combinations = q.reduce((s, x) => s * x, 1);
  // Singleton bound: |C| ≤ product of the (n − d + 1) smallest alphabets.
  const keep = Math.max(0, q.length - d + 1);
  const maxDistinct = [...q].sort((x, y) => x - y).slice(0, keep).reduce((s, x) => s * x, 1);
  // P(two random codes differ in fewer than d channels), by DP over channels.
  let dist = [1];
  for (const k of q) {
    const same = 1 / k;
    const next = new Array<number>(dist.length + 1).fill(0);
    dist.forEach((p, i) => {
      next[i]! += p * same;
      next[i + 1]! += p * (1 - same);
    });
    dist = next;
  }
  const pNear = dist.slice(0, d).reduce((s, x) => s + x, 0);
  const pairs = (population * (population - 1)) / 2;
  return {
    channels: cs.map((c, i) => ({ name: c.name, levels: q[i]! })),
    combinations,
    maxDistinct: q.length < d ? 1 : maxDistinct,
    expectedNearPairs: pairs * pNear,
    expectedIdenticalPairs: pairs / combinations,
    population,
    fits: (q.length < d ? 1 : maxDistinct) >= population,
  };
}

/**
 * Parse an identity code, `hair=afro;hairColour=black;also=blue,gold`, into params.
 * Lenient: blank parts are skipped; a value with a comma is a list. Use `formatCode` to write one.
 */
export function parseCode(code: string | undefined): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {};
  for (const part of (code ?? '').split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (k) out[k] = v.includes(',') ? v.split(',').map((x) => x.trim()).filter(Boolean) : v;
  }
  return out;
}

/** Write params as an identity code, in the channels' order (only the channels given, or all of `params`). */
export function formatCode(params: Params, channels?: readonly Channel[]): string {
  const keys = channels ? channels.map((c) => c.name).filter((k) => k in params) : Object.keys(params);
  return keys
    .map((k) => {
      const v = params[k]!;
      return `${k}=${typeof v === 'string' ? v : v.join(',')}`;
    })
    .join(';');
}

export { assignIdentities, emptyRegistry, readRegistry, type AssignIdentitiesOptions, type AssignResult, type AssignedItem, type IdentityKind, type IdentityProblem, type Placement, type Registry, type RegistryEntry } from './registry.js';
