/**
 * How `people@1` takes part in identity registries (`sigilsmith/identity` `assignIdentities`,
 * the `identity` command): an item is a member of groups, its plate is its home group (or
 * the first, or none), its other groups are ring arcs, and a member of every group gets
 * `all`. Browser-safe, no drawing code.
 */
import type { IdentityKind } from '../../identity/registry.js';
import { PEOPLE_CHANNELS, ROLES } from './meta.js';

const asList = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === 'string' ? v.split(',').map((s) => s.trim()) : []).filter(Boolean);
const uniq = (xs: string[]) => [...new Set(xs)];

export const PEOPLE_KIND: IdentityKind = {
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
      else warn({ code: 'SGS0908', message: `role \`${role}\` is not one of ${ROLES.filter((r) => r !== 'none').join(', ')}; no badge`, where: { role } });
    }
    return out;
  },
};
