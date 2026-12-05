/**
 * `identity`: give every item of a population an illustrated identity that stays distinct,
 * and keep it in a registry so adding items never changes the existing ones.
 *
 * Reads items (an array of objects), each with a key and, optionally, its groups and role.
 * Group names get colours from the generator's palette in first-seen order, kept in the
 * registry (so a group's colour never changes either). An item involved in every group
 * gets the `all` treatment. Identity channels are assigned with `sigilsmith/identity`
 * (`maximin@1`): at least `minSalientDiffs` salient channels differ from every other item
 * at the smallest size the app renders, and no identity colour sits too close to the
 * item's group colour. With `write`, the registry is saved; the output gives, per item, the
 * fields to hand the generator (`identity`, `group`, `groups`, `role`).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PEOPLE_CHANNELS, GROUPS as PEOPLE_GROUPS } from '../extras/people/meta.js';
import { ASSIGNER, assign, capacity, formatCode, parseCode, setReport, worstCaseDeltaE, type Channel, type Params } from '../identity/index.js';
import { diag, envelope, type Diagnostic, type Envelope } from './diagnostics.js';

/** The generators that declare a channel table, with their group palette. */
export const IDENTITY_GENERATORS: Record<string, { channels: readonly Channel[]; groups: Record<string, string> }> = {
  'people@1': { channels: PEOPLE_CHANNELS, groups: PEOPLE_GROUPS },
};

export const DEFAULT_REGISTRY = 'sigilsmith.identities.json';
/** Identity colours closer than this (worst-case ΔEOK) to the item's group colour are refused. */
export const MIN_GROUP_CONTRAST = 0.1;

export interface Registry {
  assigner: string;
  generator: string;
  /** Group name → palette colour name, in first-seen order. */
  groups: Record<string, string>;
  /** Item key → its identity code and the probe that produced it. */
  entries: Record<string, { identity: string; probe: number }>;
}

export interface IdentityItemOut {
  key: string;
  /** Fields to hand the generator. */
  fields: { identity: string; group: string; groups: string; role?: string };
  isNew: boolean;
  ok: boolean;
  nearest?: { key: string; salientDiffs: number; distance: number };
}

export interface IdentityOptions {
  generator?: string;
  registry?: string;
  keyField?: string;
  groupsField?: string;
  roleField?: string;
  atPx?: number;
  minSalientDiffs?: number;
  write?: boolean;
}

const asGroups = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === 'string' ? v.split(',').map((s) => s.trim()) : []).filter(Boolean);

export function identityCmd(cwd: string, items: Array<Record<string, unknown>>, o: IdentityOptions = {}): Envelope<{ registry: string; written: boolean; items: IdentityItemOut[]; groups: Record<string, string>; report: ReturnType<typeof setReport>; capacity: ReturnType<typeof capacity> } | null> {
  const diagnostics: Diagnostic[] = [];
  const ref = o.generator ?? 'people@1';
  const gen = IDENTITY_GENERATORS[ref];
  if (!gen) return envelope('identity', null, [diag('SGS0901', 'error', `\`${ref}\` declares no identity channels`, { fix: { summary: `Use one of: ${Object.keys(IDENTITY_GENERATORS).join(', ')}.` } })]);
  const keyField = o.keyField ?? 'id';
  const groupsField = o.groupsField ?? 'groups';
  const roleField = o.roleField ?? 'role';
  const atPx = o.atPx ?? 24;
  const minSalientDiffs = o.minSalientDiffs ?? 2;
  const file = resolve(cwd, o.registry ?? DEFAULT_REGISTRY);

  let reg: Registry = { assigner: ASSIGNER, generator: ref, groups: {}, entries: {} };
  if (existsSync(file)) {
    try {
      reg = { ...reg, ...JSON.parse(readFileSync(file, 'utf8')) };
    } catch (e) {
      return envelope('identity', null, [diag('SGS0902', 'error', `registry \`${o.registry ?? DEFAULT_REGISTRY}\` is not JSON: ${(e as Error).message}`)]);
    }
    if (reg.generator !== ref || reg.assigner !== ASSIGNER)
      return envelope('identity', null, [diag('SGS0902', 'error', `registry was made for ${reg.generator} with ${reg.assigner}, not ${ref} with ${ASSIGNER}`, { fix: { summary: 'Pass the registry made for this generator, or a new registry path.' } })]);
  }

  // Groups: colours in first-seen order; a group's colour never changes once given.
  const palette = Object.keys(gen.groups);
  const allGroups = new Set<string>();
  for (const it of items) for (const g of asGroups(it[groupsField])) allGroups.add(g);
  for (const g of [...allGroups].sort()) {
    if (reg.groups[g]) continue;
    const used = new Set(Object.values(reg.groups));
    const free = palette.find((c) => !used.has(c));
    if (!free) diagnostics.push(diag('SGS0903', 'warning', `more groups than the palette has colours (${palette.length}): \`${g}\` shares a colour`, { where: { group: g } }));
    reg.groups[g] = free ?? palette[Object.keys(reg.groups).length % palette.length]!;
  }

  const channels = gen.channels;
  const identity = channels.filter((c) => c.role === 'identity');
  const colourHex = (c: Channel, v: unknown) => (typeof v === 'string' ? (c.colours?.[c.levels.indexOf(v)] ?? undefined) : undefined);
  const groupChannel = channels.find((c) => c.role === 'encode' && c.kind === 'colour');
  const clashes = (p: Params, groupColour: string | undefined) => {
    if (!groupColour || !groupChannel) return false;
    const g = colourHex(groupChannel, groupColour);
    if (!g) return false;
    return identity.some((c) => {
      const hex = c.kind === 'colour' ? colourHex(c, p[c.name]) : undefined;
      return hex !== undefined && worstCaseDeltaE(hex, g) < MIN_GROUP_CONTRAST;
    });
  };

  const peers: { key: string; params: Params }[] = Object.entries(reg.entries).map(([key, e]) => ({ key, params: parseCode(e.identity) }));
  const out: IdentityItemOut[] = [];
  const keys = new Set<string>();
  for (const it of items) {
    const key = it[keyField];
    if (key === undefined || key === null || key === '') {
      diagnostics.push(diag('SGS0904', 'warning', `an item has no \`${keyField}\`; skipped`));
      continue;
    }
    const k = String(key);
    if (keys.has(k)) continue;
    keys.add(k);
    const gs = asGroups(it[groupsField]);
    const everywhere = allGroups.size > 1 && gs.length === allGroups.size;
    const primary = everywhere ? 'all' : gs[0] ? reg.groups[gs[0]]! : 'none';
    const others = everywhere ? [] : gs.slice(1).map((g) => reg.groups[g]!);
    const role = typeof it[roleField] === 'string' ? (it[roleField] as string) : undefined;
    let entry = reg.entries[k];
    let res: { ok: boolean; nearest?: { index: number; salientDiffs: number; distance: number } } = { ok: true };
    const isNew = !entry;
    if (!entry) {
      const others_ = peers.map((p) => p.params);
      const a = assign(k, identity, { peers: others_, atPx, minSalientDiffs, accept: (p) => !clashes(p, primary) });
      entry = { identity: formatCode(a.params, identity), probe: a.probe };
      reg.entries[k] = entry;
      peers.push({ key: k, params: a.params });
      res = { ok: a.ok, ...(a.nearest ? { nearest: a.nearest } : {}) };
      if (!a.ok) diagnostics.push(diag('SGS0905', 'warning', `\`${k}\` could not be kept ${minSalientDiffs} clear differences from every other item`, { where: { key: k, nearest: a.nearest ? peers[a.nearest.index]?.key : undefined } }));
    } else if (clashes(parseCode(entry.identity), primary)) {
      diagnostics.push(diag('SGS0906', 'warning', `\`${k}\`: an identity colour is close to its group colour (${primary}); the face stays as assigned`, { where: { key: k, group: primary } }));
    }
    out.push({
      key: k,
      fields: { identity: entry.identity, group: primary, groups: others.join(','), ...(role ? { role } : {}) },
      isNew,
      ok: res.ok,
      ...(res.nearest ? { nearest: { key: peers[res.nearest.index]!.key, salientDiffs: res.nearest.salientDiffs, distance: Math.round(res.nearest.distance * 1000) / 1000 } } : {}),
    });
  }

  const list = out.map((x) => parseCode(x.fields.identity));
  const report = setReport(list, identity, { atPx, minSalientDiffs });
  const cap = capacity(identity, Math.max(out.length, 2), { atPx, minSalientDiffs });
  if (!cap.fits) diagnostics.push(diag('SGS0907', 'warning', `at ${atPx} px the ${ref} identity space holds at most ${cap.maxDistinct} items that differ in ${minSalientDiffs} salient channels; you have ${out.length}`, { fix: { summary: 'Render larger (more channels become salient), lower minSalientDiffs to 1, or show the name beside the image.' } }));
  if (o.write) writeFileSync(file, `${JSON.stringify(reg, null, 2)}\n`);
  return envelope('identity', { registry: o.registry ?? DEFAULT_REGISTRY, written: Boolean(o.write), items: out, groups: reg.groups, report, capacity: cap }, diagnostics);
}
