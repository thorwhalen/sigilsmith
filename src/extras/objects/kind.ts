/**
 * How `objects@1` takes part in identity registries: a tool belongs to its owner group (the
 * plate), and its kind, when given, chooses the object (`search` → magnifier) while the
 * search picks body colour, tilt and tag around it. Browser-safe, no drawing code.
 */
import type { Params } from '../../identity/index.js';
import type { IdentityKind } from '../../identity/registry.js';
import { OBJECTS, OBJECTS_CHANNELS, OBJECT_WORDS, type ObjectName } from './meta.js';

const STEMS = [/ies$/, /ing$/, /ed$/, /er$/, /es$/, /s$/];
const STEM_TO = ['y', '', '', '', '', ''];

/** The object a tool's kind names: by object name, else by the first word found in `OBJECT_WORDS`. */
export function objectFor(kind: string): ObjectName | undefined {
  const words = kind.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  for (const w of words) {
    const forms = [w, ...STEMS.map((re, i) => (re.test(w) && w.length > 4 ? w.replace(re, STEM_TO[i]!) : '')).filter(Boolean)];
    for (const f of forms) {
      if ((OBJECTS as readonly string[]).includes(f)) return f as ObjectName;
      for (const o of Object.keys(OBJECT_WORDS) as ObjectName[]) if (OBJECT_WORDS[o].includes(f)) return o;
    }
  }
  return undefined;
}

export const OBJECTS_KIND: IdentityKind = {
  channels: OBJECTS_CHANNELS,
  everywhere: false,
  groupsOf(item, o) {
    const v = item[o.groupsField ?? 'owner'];
    const own = Array.isArray(v) ? v[0] : typeof v === 'string' ? v.split(',')[0]?.trim() : v;
    return own === undefined || own === null || own === '' ? { groups: [], primary: false } : { groups: [String(own)], primary: true };
  },
  fieldsOf: (_item, p) => ({ group: p.plate }),
  fixedOf(item, o, warn) {
    const raw = item[o.kindField ?? 'kind'];
    if (typeof raw !== 'string' || !raw.trim()) return {};
    const object = objectFor(raw);
    if (!object) warn({ code: 'SGS0910', message: `kind \`${raw}\` names no object (${OBJECTS.join(', ')}); the object is chosen freely`, where: { kind: raw } });
    return object ? ({ object } as Params) : {};
  },
};
