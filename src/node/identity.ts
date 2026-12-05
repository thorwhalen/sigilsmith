/**
 * `identity`: give every item of a population an illustrated identity that stays distinct,
 * and keep it in a registry so adding items never changes the existing ones.
 *
 * One registry serves every illustrated generator of a project (`people@1` for members,
 * `buildings@1` for their groups, ...), so a group's colour is the same on its building and
 * on its members. Group colours are given in first-seen order (items in input order, each
 * item's groups in order) and never change once given. Identity channels are assigned with
 * `sigilsmith/identity` (`maximin@1`): at least `minSalientDiffs` salient channels differ
 * from every other item of the same generator at the smallest size the app renders, and no
 * identity colour sits too close to the item's own group colour.
 *
 * Per generator, a kind (`IDENTITY_KINDS`) says where an item's groups come from and which
 * fields to hand the generator; a new illustrated generator adds one entry there.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BUILDINGS_CHANNELS } from '../extras/buildings/meta.js';
import { GROUPS, PEOPLE_CHANNELS, ROLES } from '../extras/people/meta.js';
import { ASSIGNER, assign, capacity, formatCode, parseCode, setReport, worstCaseDeltaE, type Channel, type Params } from '../identity/index.js';
import { diag, envelope, type Diagnostic, type Envelope } from './diagnostics.js';

export const DEFAULT_REGISTRY = 'sigilsmith.identities.json';
/** Identity colours closer than this (worst-case ΔEOK) to the item's group colour are refused. */
export const MIN_GROUP_CONTRAST = 0.1;
/** The group palette every illustrated generator shares, in prefix order. */
export const GROUP_PALETTE: Readonly<Record<string, string>> = GROUPS;

/** Where an item's groups sit, as the operation resolved them (colour names, not group names). */
export interface Placement {
  /** Plate colour: a palette colour, `all` (in every group) or `none`. */
  plate: string;
  /** Other groups' colours, for ring arcs. */
  others: string[];
}

export interface IdentityKind {
  channels: readonly Channel[];
  /** The item's own group names, primary first when it has one (`primary: false` when it has none). */
  groupsOf(item: Record<string, unknown>, o: { keyField: string; groupsField?: string; homeField?: string }): { groups: string[]; primary: boolean };
  /** Whether "in every group" (`all`) applies to this kind. */
  everywhere: boolean;
  /** Fields to hand the generator, besides `identity`. */
  fieldsOf(item: Record<string, unknown>, placement: Placement, o: Pick<IdentityOptions, 'roleField'>, warn: (d: Diagnostic) => void): Record<string, string>;
}

const asList = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === 'string' ? v.split(',').map((s) => s.trim()) : []).filter(Boolean);
const uniq = (xs: string[]) => [...new Set(xs)];

/** Members, tools: the groups an item belongs to. Buildings: the group the item is. */
export const IDENTITY_KINDS: Record<string, IdentityKind> = {
  'people@1': {
    channels: PEOPLE_CHANNELS,
    everywhere: true,
    groupsOf(item, o) {
      const groups = uniq(asList(item[o.groupsField ?? 'groups']));
      if (!o.homeField) return { groups, primary: groups.length > 0 };
      const home = typeof item[o.homeField] === 'string' ? (item[o.homeField] as string).trim() : '';
      return home ? { groups: uniq([home, ...groups]), primary: true } : { groups, primary: false };
    },
    fieldsOf(item, p, o, warn) {
      const role = item[o.roleField ?? 'role'];
      const out: Record<string, string> = { group: p.plate, groups: p.others.join(',') };
      if (typeof role === 'string' && role) {
        if ((ROLES as readonly string[]).includes(role)) out.role = role;
        else warn(diag('SGS0908', 'warning', `role \`${role}\` is not one of ${ROLES.filter((r) => r !== 'none').join(', ')}; no badge`, { where: { role } }));
      }
      return out;
    },
  },
  'buildings@1': {
    channels: BUILDINGS_CHANNELS,
    everywhere: false,
    groupsOf(item, o) {
      // The building is its group: its key names it, unless a field is given.
      const own = o.groupsField ? asList(item[o.groupsField])[0] : item[o.keyField];
      return own === undefined || own === null || own === '' ? { groups: [], primary: false } : { groups: [String(own)], primary: true };
    },
    fieldsOf: (_item, p) => ({ group: p.plate }),
  },
};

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

export interface IdentityItemOut {
  key: string;
  /** Fields to hand the generator. */
  fields: Record<string, string>;
  isNew: boolean;
  ok: boolean;
  nearest?: { key: string; salientDiffs: number; distance: number };
}

export interface IdentityOptions {
  generator?: string;
  registry?: string;
  keyField?: string;
  groupsField?: string;
  /** Field naming the item's home group (its plate). Without it the first of `groupsField` is. With it, an item without a home gets a neutral plate and every group as an arc. */
  homeField?: string;
  roleField?: string;
  atPx?: number;
  minSalientDiffs?: number;
  write?: boolean;
}

const dict = <T>(): Record<string, T> => Object.create(null) as Record<string, T>;
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Read and check a registry file; every map comes back prototype-free. */
export function readRegistry(text: string, channelsOf: (ref: string) => readonly Channel[] | undefined): { registry?: Registry; problem?: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    return { problem: `not JSON: ${(e as Error).message}` };
  }
  if (!isObj(raw)) return { problem: 'not a JSON object' };
  if (raw.assigner !== ASSIGNER) return { problem: `made with ${String(raw.assigner)}, not ${ASSIGNER}` };
  if (!isObj(raw.groups) || !isObj(raw.entries)) return { problem: '`groups` and `entries` must be objects' };
  const reg: Registry = { assigner: ASSIGNER, groups: dict(), entries: dict() };
  for (const [g, c] of Object.entries(raw.groups)) {
    if (typeof c !== 'string' || !own(GROUP_PALETTE, c)) return { problem: `group \`${g}\` has colour \`${String(c)}\`, not one of ${Object.keys(GROUP_PALETTE).join(', ')}` };
    reg.groups[g] = c;
  }
  for (const [ref, byKey] of Object.entries(raw.entries)) {
    const channels = channelsOf(ref);
    if (!channels) return { problem: `entries for \`${ref}\`, which declares no identity channels` };
    if (!isObj(byKey)) return { problem: `entries.${ref} must be an object` };
    const out = (reg.entries[ref] = dict<RegistryEntry>());
    for (const [key, e] of Object.entries(byKey)) {
      if (!isObj(e) || typeof e.identity !== 'string' || typeof e.probe !== 'number') return { problem: `entries.${ref}.${key} must be { identity, probe }` };
      for (const [name, v] of Object.entries(parseCode(e.identity))) {
        const c = channels.find((x) => x.name === name);
        if (!c || (typeof v === 'string' && !c.levels.includes(v))) return { problem: `entries.${ref}.${key}: \`${name}=${String(v)}\` is not a level of ${ref}` };
      }
      out[key] = { identity: e.identity, probe: e.probe, ...(e.ok === false ? { ok: false as const } : {}) };
    }
  }
  return { registry: reg };
}

type Data = { registry: string; written: boolean; items: IdentityItemOut[]; groups: Record<string, string>; report: ReturnType<typeof setReport>; capacity: ReturnType<typeof capacity> };

export function identityCmd(cwd: string, items: Array<Record<string, unknown>>, o: IdentityOptions = {}): Envelope<Data | null> {
  const diagnostics: Diagnostic[] = [];
  const warn = (d: Diagnostic) => diagnostics.push(d);
  const ref = o.generator ?? 'people@1';
  const kind = IDENTITY_KINDS[ref];
  if (!kind) return envelope('identity', null, [diag('SGS0901', 'error', `\`${ref}\` declares no identity channels`, { fix: { summary: `Use one of: ${Object.keys(IDENTITY_KINDS).join(', ')}.` } })]);
  const keyField = o.keyField ?? 'id';
  const atPx = o.atPx ?? 24;
  const minSalientDiffs = o.minSalientDiffs ?? 2;
  const regPath = o.registry ?? DEFAULT_REGISTRY;
  const file = resolve(cwd, regPath);

  let reg: Registry = { assigner: ASSIGNER, groups: dict(), entries: dict() };
  if (existsSync(file)) {
    const r = readRegistry(readFileSync(file, 'utf8'), (x) => IDENTITY_KINDS[x]?.channels);
    if (!r.registry) return envelope('identity', null, [diag('SGS0902', 'error', `registry \`${regPath}\` ${r.problem}`)]);
    reg = r.registry;
  }
  const entries = (reg.entries[ref] ??= dict<RegistryEntry>());

  // Items: keyed, deduplicated, with their group names.
  const seen = new Set<string>();
  const rows: Array<{ key: string; item: Record<string, unknown>; groups: string[]; primary: boolean }> = [];
  for (const item of items) {
    const raw = item[keyField];
    if (raw === undefined || raw === null || raw === '') {
      warn(diag('SGS0904', 'warning', `an item has no \`${keyField}\`; skipped`));
      continue;
    }
    const key = String(raw);
    if (seen.has(key)) {
      warn(diag('SGS0904', 'warning', `\`${key}\` appears twice; the first is used`, { where: { key } }));
      continue;
    }
    seen.add(key);
    rows.push({ key, item, ...kind.groupsOf(item, { keyField, ...(o.groupsField ? { groupsField: o.groupsField } : {}), ...(o.homeField ? { homeField: o.homeField } : {}) }) });
  }

  // Group colours, first seen first; a group's colour never changes once given.
  const palette = Object.keys(GROUP_PALETTE);
  for (const row of rows)
    for (const g of row.groups) {
      if (own(reg.groups, g)) continue;
      const used = new Set(Object.values(reg.groups));
      const free = palette.find((c) => !used.has(c));
      if (!free) warn(diag('SGS0903', 'warning', `more groups than the palette has colours (${palette.length}): \`${g}\` shares a colour`, { where: { group: g } }));
      reg.groups[g] = free ?? palette[Object.keys(reg.groups).length % palette.length]!;
    }
  const known = Object.keys(reg.groups);

  const identity = kind.channels.filter((c) => c.role === 'identity');
  const hexOf = (c: Channel, v: unknown) => (typeof v === 'string' ? c.colours?.[c.levels.indexOf(v)] : undefined);
  const clashes = (p: Params, plate: string) => {
    const g = GROUP_PALETTE[plate];
    if (!g) return false;
    return identity.some((c) => {
      const hex = c.kind === 'colour' ? hexOf(c, p[c.name]) : undefined;
      return hex !== undefined && worstCaseDeltaE(hex, g) < MIN_GROUP_CONTRAST;
    });
  };

  const peers: { key: string; params: Params }[] = Object.entries(entries).map(([key, e]) => ({ key, params: parseCode(e.identity) }));
  const out: IdentityItemOut[] = [];
  for (const row of rows) {
    const colours = row.groups.map((g) => reg.groups[g]!);
    const everywhere = kind.everywhere && known.length > 1 && known.every((g) => row.groups.includes(g));
    const placement: Placement = everywhere ? { plate: 'all', others: [] } : row.primary ? { plate: colours[0]!, others: uniq(colours.slice(1)) } : { plate: 'none', others: uniq(colours) };
    let entry = own(entries, row.key) ? entries[row.key] : undefined;
    const isNew = !entry;
    let nearest: IdentityItemOut['nearest'];
    if (!entry) {
      const a = assign(row.key, identity, { peers: peers.map((p) => p.params), atPx, minSalientDiffs, accept: (p) => !clashes(p, placement.plate) });
      entry = { identity: formatCode(a.params, identity), probe: a.probe, ...(a.ok ? {} : { ok: false as const }) };
      entries[row.key] = entry;
      if (a.nearest) nearest = { key: peers[a.nearest.index]!.key, salientDiffs: a.nearest.salientDiffs, distance: Math.round(a.nearest.distance * 1000) / 1000 };
      peers.push({ key: row.key, params: a.params });
    } else if (clashes(parseCode(entry.identity), placement.plate)) {
      warn(diag('SGS0906', 'warning', `\`${row.key}\`: an identity colour is close to its group colour (${placement.plate}); the face stays as assigned`, { where: { key: row.key, group: placement.plate } }));
    }
    if (entry.ok === false) warn(diag('SGS0905', 'warning', `\`${row.key}\` could not be kept ${minSalientDiffs} clear differences from every other item`, { where: { key: row.key, ...(nearest ? { nearest: nearest.key } : {}) } }));
    out.push({ key: row.key, fields: { identity: entry.identity, ...kind.fieldsOf(row.item, placement, o, warn) }, isNew, ok: entry.ok !== false, ...(nearest ? { nearest } : {}) });
  }

  // The report and the capacity cover everything this generator has in the registry.
  const all = Object.values(entries).map((e) => parseCode(e.identity));
  const report = setReport(all, identity, { atPx, minSalientDiffs });
  const cap = capacity(identity, Math.max(all.length, 2), { atPx, minSalientDiffs });
  if (!cap.fits) warn(diag('SGS0907', 'warning', `at ${atPx} px the ${ref} identity space holds at most ${cap.maxDistinct} items that differ in ${minSalientDiffs} salient channels; the registry has ${all.length}`, { fix: { summary: 'Render larger (more channels become salient), lower minSalientDiffs to 1, or show the name beside the image.' } }));
  if (o.write) writeFileSync(file, `${JSON.stringify(reg, null, 2)}\n`);
  return envelope('identity', { registry: regPath, written: Boolean(o.write), items: out, groups: { ...reg.groups }, report, capacity: cap }, diagnostics);
}
