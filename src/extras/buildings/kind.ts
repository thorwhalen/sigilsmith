/**
 * How `buildings@1` takes part in identity registries: the building is its group, named by
 * the item's key (or by `groupsField`), so its plate takes the colour its members wear.
 * Browser-safe, no drawing code.
 */
import type { IdentityKind } from '../../identity/registry.js';
import { BUILDINGS_CHANNELS } from './meta.js';

export const BUILDINGS_KIND: IdentityKind = {
  channels: BUILDINGS_CHANNELS,
  everywhere: false,
  groupsOf(item, o) {
    const v = o.groupsField ? item[o.groupsField] : item[o.keyField];
    const own = Array.isArray(v) ? v[0] : typeof v === 'string' ? v.split(',')[0]?.trim() : v;
    return own === undefined || own === null || own === '' ? { groups: [], primary: false } : { groups: [String(own)], primary: true };
  },
  fieldsOf: (_item, p) => ({ group: p.plate }),
};
