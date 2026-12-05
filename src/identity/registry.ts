/**
 * Identity registries: assign illustrated identities to a population and keep them, as a
 * pure function of a registry value (no files, no Node), so the same code runs in the CLI
 * (`sigilsmith identity`, a file adapter) and in a browser app that assigns a newcomer.
 *
 * A registry serves every illustrated generator of an app: one colour per group (first seen
 * first, never changed once given), and per generator each item's identity code. A generator
 * takes part through an `IdentityKind`: its channels, where an item's groups come from, and
 * which fields to hand the generator.
 */
import { ASSIGNER, assign, capacity, formatCode, parseCode, setReport, type Channel, type Params } from './index.js';
import { worstCaseDeltaE } from './colour.js';

/** Where an item's groups sit, as colours (not group names). */
export interface Placement {
  /** Plate colour: a palette colour, `all` (in every group) or `none`. */
  plate: string;
  /** Other groups' colours, for ring arcs. */
  others: string[];
}

/** A problem worth telling the user; the host adds fixes and severities. */
export interface IdentityProblem {
  code: string;
  message: string;
  where?: Record<string, unknown>;
}

export interface IdentityKind {
  channels: readonly Channel[];
  /** The item's own group names, primary first when it has one (`primary: false` when it has none). */
  groupsOf(item: Record<string, unknown>, o: { keyField: string; groupsField?: string; homeField?: string }): { groups: string[]; primary: boolean };
  /** Whether "in every group" (`all`) applies to this kind. */
  everywhere: boolean;
  /** Fields to hand the generator, besides `identity`. */
  fieldsOf(item: Record<string, unknown>, placement: Placement, o: { roleField?: string }, warn: (p: IdentityProblem) => void): Record<string, string>;
  /** Identity channels the item's meaning decides (a tool's kind → its object); the search never changes them. Read for new items only: a stored identity is kept. */
  fixedOf?(item: Record<string, unknown>, o: { kindField?: string }, warn: (p: IdentityProblem) => void): Params;
}

export interface RegistryEntry {
  identity: string;
  probe: number;
  /** Present (false) when the assignment could not keep the required distance. */
  ok?: false;
}
export interface Registry {
  assigner: string;
  /** Group name → palette colour name, in first-seen order. */
  groups: Record<string, string>;
  /** Generator ref → item key → its identity. */
  entries: Record<string, Record<string, RegistryEntry>>;
}

export interface AssignIdentitiesOptions {
  keyField?: string;
  /** Field holding the groups (people: the groups it is in; buildings: the group it is, default its key). */
  groupsField?: string;
  /** Field naming the home group (the plate). With it, an item without a home gets a neutral plate and every group as an arc. */
  homeField?: string;
  roleField?: string;
  /** Field holding the item's kind, for generators whose kind decides a channel (objects@1: `search` → magnifier; default `kind`). */
  kindField?: string;
  /** Smallest size the app renders (default 24). */
  atPx?: number;
  /** Channels that must clearly differ between any two items (default 2). */
  minSalientDiffs?: number;
  /** Identity colours closer than this (worst-case ΔEOK) to the item's group colour are refused (default 0.1). */
  minGroupContrast?: number;
}

export interface AssignedItem {
  key: string;
  /** Fields to hand the generator. */
  fields: Record<string, string>;
  isNew: boolean;
  ok: boolean;
  nearest?: { key: string; salientDiffs: number; distance: number };
}

export interface AssignResult {
  /** The registry with the new entries and group colours (a new value; the input is not changed). */
  registry: Registry;
  items: AssignedItem[];
  groups: Record<string, string>;
  /** Over everything this generator has in the registry, not only the items given. */
  report: ReturnType<typeof setReport>;
  capacity: ReturnType<typeof capacity>;
  problems: IdentityProblem[];
}

const dict = <T>(): Record<string, T> => Object.create(null) as Record<string, T>;
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const uniq = (xs: string[]) => [...new Set(xs)];

export const emptyRegistry = (): Registry => ({ assigner: ASSIGNER, groups: dict(), entries: dict() });

/** Check a parsed registry (from JSON or a store); every map comes back prototype-free. */
/**
 * Entries for a generator `channelsOf` does not know (a newer sigilsmith's, an extension not
 * loaded here) are kept as they are and listed in `kept`, so an older tool never breaks or
 * drops them.
 */
export function readRegistry(raw: unknown, o: { palette: Readonly<Record<string, string>>; channelsOf: (ref: string) => readonly Channel[] | undefined }): { registry?: Registry; problem?: string; kept?: string[] } {
  if (!isObj(raw)) return { problem: 'is not a JSON object' };
  if (raw.assigner !== ASSIGNER) return { problem: `was made with ${String(raw.assigner)}, not ${ASSIGNER}` };
  if (!isObj(raw.groups) || !isObj(raw.entries)) return { problem: 'needs `groups` and `entries` objects' };
  const reg = emptyRegistry();
  for (const [g, c] of Object.entries(raw.groups)) {
    if (typeof c !== 'string' || !own(o.palette, c)) return { problem: `gives group \`${g}\` the colour \`${String(c)}\`, not one of ${Object.keys(o.palette).join(', ')}` };
    reg.groups[g] = c;
  }
  const kept: string[] = [];
  for (const [ref, byKey] of Object.entries(raw.entries)) {
    if (!isObj(byKey)) return { problem: `entries.${ref} must be an object` };
    const channels = o.channelsOf(ref);
    if (!channels) {
      kept.push(ref);
      reg.entries[ref] = byKey as Record<string, RegistryEntry>;
      continue;
    }
    const out = (reg.entries[ref] = dict<RegistryEntry>());
    for (const [key, e] of Object.entries(byKey)) {
      if (!isObj(e) || typeof e.identity !== 'string' || typeof e.probe !== 'number') return { problem: `entries.${ref}.${key} must be { identity, probe }` };
      for (const [name, v] of Object.entries(parseCode(e.identity))) {
        const c = channels.find((x) => x.name === name);
        if (!c || c.role !== 'identity' || (typeof v === 'string' && !c.levels.includes(v))) return { problem: `entries.${ref}.${key}: \`${name}=${String(v)}\` is not an identity level of ${ref}` };
      }
      out[key] = { identity: e.identity, probe: e.probe, ...(e.ok === false ? { ok: false as const } : {}) };
    }
  }
  return { registry: reg, ...(kept.length ? { kept } : {}) };
}

function cloneRegistry(r: Registry): Registry {
  const out = emptyRegistry();
  for (const [g, c] of Object.entries(r.groups)) out.groups[g] = c;
  for (const [ref, byKey] of Object.entries(r.entries)) {
    const m = (out.entries[ref] = dict<RegistryEntry>());
    for (const [k, e] of Object.entries(byKey)) m[k] = { ...e };
  }
  return out;
}

/**
 * Assign identities for one generator to items, against a registry: new items get an
 * identity that keeps `minSalientDiffs` clear differences from every other item of that
 * generator; existing ones keep theirs; new groups get the next free palette colour.
 */
export function assignIdentities(registry: Registry, items: ReadonlyArray<Record<string, unknown>>, ref: string, kind: IdentityKind, o: AssignIdentitiesOptions & { palette: Readonly<Record<string, string>> }): AssignResult {
  const problems: IdentityProblem[] = [];
  const warn = (p: IdentityProblem) => problems.push(p);
  const keyField = o.keyField ?? 'id';
  const atPx = o.atPx ?? 24;
  const minSalientDiffs = o.minSalientDiffs ?? 2;
  const minContrast = o.minGroupContrast ?? 0.1;
  const reg = cloneRegistry(registry);
  const entries = (reg.entries[ref] ??= dict<RegistryEntry>());

  const seen = new Set<string>();
  const rows: Array<{ key: string; item: Record<string, unknown>; groups: string[]; primary: boolean }> = [];
  for (const item of items) {
    const raw = item[keyField];
    if (raw === undefined || raw === null || raw === '') {
      warn({ code: 'SGS0904', message: `an item has no \`${keyField}\`; skipped` });
      continue;
    }
    const key = String(raw);
    if (seen.has(key)) {
      warn({ code: 'SGS0904', message: `\`${key}\` appears twice; the first is used`, where: { key } });
      continue;
    }
    seen.add(key);
    rows.push({ key, item, ...kind.groupsOf(item, { keyField, ...(o.groupsField ? { groupsField: o.groupsField } : {}), ...(o.homeField ? { homeField: o.homeField } : {}) }) });
  }

  // Group colours, first seen first; a group's colour never changes once given.
  const palette = Object.keys(o.palette);
  for (const row of rows)
    for (const g of row.groups) {
      if (own(reg.groups, g)) continue;
      const used = new Set(Object.values(reg.groups));
      const free = palette.find((c) => !used.has(c));
      if (!free) warn({ code: 'SGS0903', message: `more groups than the palette has colours (${palette.length}): \`${g}\` shares a colour`, where: { group: g } });
      reg.groups[g] = free ?? palette[Object.keys(reg.groups).length % palette.length]!;
    }
  const known = Object.keys(reg.groups);

  const identity = kind.channels.filter((c) => c.role === 'identity');
  const hexOf = (c: Channel, v: unknown) => (typeof v === 'string' ? c.colours?.[c.levels.indexOf(v)] : undefined);
  const clashes = (p: Params, plate: string) => {
    const g = own(o.palette, plate) ? o.palette[plate] : undefined;
    if (!g) return false;
    return identity.some((c) => {
      const hex = c.kind === 'colour' ? hexOf(c, p[c.name]) : undefined;
      return hex !== undefined && worstCaseDeltaE(hex, g) < minContrast;
    });
  };

  // Fixed values must be identity levels, or the registry written would not read back.
  const fixedOf = (key: string, item: Record<string, unknown>): Params => {
    const out: Record<string, string> = {};
    for (const [name, v] of Object.entries(kind.fixedOf?.(item, o, warn) ?? {})) {
      const c = identity.find((x) => x.name === name);
      if (c && typeof v === 'string' && c.levels.includes(v)) out[name] = v;
      else warn({ code: 'SGS0911', message: `\`${key}\`: \`${name}=${String(v)}\` is not an identity level of ${ref}; ignored`, where: { key, channel: name } });
    }
    return out;
  };
  const peers: { key: string; params: Params }[] = Object.entries(entries).map(([key, e]) => ({ key, params: parseCode(e.identity) }));
  const out: AssignedItem[] = [];
  for (const row of rows) {
    const colours = row.groups.map((g) => reg.groups[g]!);
    const everywhere = kind.everywhere && known.length > 1 && known.every((g) => row.groups.includes(g));
    const placement: Placement = everywhere ? { plate: 'all', others: [] } : row.primary ? { plate: colours[0]!, others: uniq(colours.slice(1)) } : { plate: 'none', others: uniq(colours) };
    let entry = own(entries, row.key) ? entries[row.key] : undefined;
    const isNew = !entry;
    let nearest: AssignedItem['nearest'];
    if (!entry) {
      const fixed = fixedOf(row.key, row.item);
      const a = assign(row.key, identity, { peers: peers.map((p) => p.params), atPx, minSalientDiffs, fixed, accept: (p) => !clashes(p, placement.plate) });
      entry = { identity: formatCode(a.params, identity), probe: a.probe, ...(a.ok ? {} : { ok: false as const }) };
      entries[row.key] = entry;
      if (a.nearest) nearest = { key: peers[a.nearest.index]!.key, salientDiffs: a.nearest.salientDiffs, distance: Math.round(a.nearest.distance * 1000) / 1000 };
      peers.push({ key: row.key, params: a.params });
    } else if (clashes(parseCode(entry.identity), placement.plate)) {
      warn({ code: 'SGS0906', message: `\`${row.key}\`: an identity colour is close to its group colour (${placement.plate}); the look stays as assigned`, where: { key: row.key, group: placement.plate } });
    }
    if (entry.ok === false) warn({ code: 'SGS0905', message: `\`${row.key}\` could not be kept ${minSalientDiffs} clear differences from every other item`, where: { key: row.key, ...(nearest ? { nearest: nearest.key } : {}) } });
    out.push({ key: row.key, fields: { identity: entry.identity, ...kind.fieldsOf(row.item, placement, o, warn) }, isNew, ok: entry.ok !== false, ...(nearest ? { nearest } : {}) });
  }

  const all = Object.values(entries).map((e) => parseCode(e.identity));
  const report = setReport(all, identity, { atPx, minSalientDiffs });
  const cap = capacity(identity, Math.max(all.length, 2), { atPx, minSalientDiffs });
  if (!cap.fits) warn({ code: 'SGS0907', message: `at ${atPx} px the ${ref} identity space holds at most ${cap.maxDistinct} items that differ in ${minSalientDiffs} salient channels; the registry has ${all.length}` });
  return { registry: reg, items: out, groups: { ...reg.groups }, report, capacity: cap, problems };
}
