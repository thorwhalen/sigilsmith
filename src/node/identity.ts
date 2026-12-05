/**
 * `identity`: the file adapter over `sigilsmith/identity` `assignIdentities`. Reads items
 * and the registry file (`sigilsmith.identities.json`), assigns, and with `write` saves the
 * registry; turns problems into diagnostics with fixes.
 *
 * The generators that take part are the ones whose manifest declares `identity` (an
 * `IdentityKind`): `people@1`, `buildings@1` and `objects@1` today. A new illustrated generator, built-in
 * or extension, takes part by declaring it; nothing here changes.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { GROUPS } from '../extras/_shared/groups.js';
import { assignIdentities, emptyRegistry, readRegistry, type AssignIdentitiesOptions, type AssignResult, type IdentityKind } from '../identity/registry.js';
import { BUILTIN_BY_REF } from './builtins.js';
import { diag, envelope, type Envelope } from './diagnostics.js';

export const DEFAULT_REGISTRY = 'sigilsmith.identities.json';

/** The generators that declare how they take part in identity registries. */
export function identityKinds(): Record<string, IdentityKind> {
  return Object.fromEntries(Object.entries(BUILTIN_BY_REF).flatMap(([ref, b]) => (b.identity ? [[ref, b.identity]] : [])));
}

export interface IdentityOptions extends AssignIdentitiesOptions {
  generator?: string;
  registry?: string;
  write?: boolean;
}

type Data = Omit<AssignResult, 'registry' | 'problems'> & { registry: string; written: boolean };

export function identityCmd(cwd: string, items: ReadonlyArray<Record<string, unknown>>, o: IdentityOptions = {}): Envelope<Data | null> {
  const kinds = identityKinds();
  const ref = o.generator ?? 'people@1';
  const kind = Object.prototype.hasOwnProperty.call(kinds, ref) ? kinds[ref] : undefined;
  if (!kind) return envelope('identity', null, [diag('SGS0901', 'error', `\`${ref}\` declares no identity channels`, { fix: { summary: `Use one of: ${Object.keys(kinds).join(', ')}.` } })]);
  const regPath = o.registry ?? DEFAULT_REGISTRY;
  const file = resolve(cwd, regPath);
  const diagnostics0: ReturnType<typeof diag>[] = [];
  let registry = emptyRegistry();
  if (existsSync(file)) {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(file, 'utf8'));
    } catch (e) {
      return envelope('identity', null, [diag('SGS0902', 'error', `registry \`${regPath}\` is not JSON: ${(e as Error).message}`)]);
    }
    const r = readRegistry(raw, { palette: GROUPS, channelsOf: (x) => kinds[x]?.channels });
    if (!r.registry) return envelope('identity', null, [diag('SGS0902', 'error', `registry \`${regPath}\` ${r.problem}`)]);
    registry = r.registry;
    for (const x of r.kept ?? []) diagnostics0.push(diag('SGS0909', 'warning', `registry \`${regPath}\` has entries for \`${x}\`, which is not loaded here; they are kept as they are`, { where: { generator: x } }));
  }
  const { generator: _g, registry: _r, write, ...assignOpts } = o;
  const res = assignIdentities(registry, items, ref, kind, { ...assignOpts, palette: GROUPS });
  const diagnostics = [...diagnostics0, ...res.problems.map((p) =>
    diag(p.code, 'warning', p.message, {
      ...(p.where ? { where: p.where } : {}),
      ...(p.code === 'SGS0907' ? { fix: { summary: 'Render larger (more channels become salient), lower minSalientDiffs to 1, or show the name beside the image.' } } : {}),
    }),
  )];
  if (write) writeFileSync(file, `${JSON.stringify(res.registry, null, 2)}\n`);
  const { registry: _reg, problems: _p, ...rest } = res;
  return envelope('identity', { ...rest, registry: regPath, written: Boolean(write) }, diagnostics);
}
