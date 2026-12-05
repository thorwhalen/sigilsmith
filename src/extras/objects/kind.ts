/**
 * How `objects@1` takes part in identity registries: a tool belongs to its owner group (the
 * plate), and its kind, when given, chooses the object (`search` → magnifier) while the
 * search picks body colour, tilt and tag around it. Browser-safe, no drawing code.
 */
import type { Params } from '../../identity/index.js';
import type { IdentityKind } from '../../identity/registry.js';
import { OBJECTS, OBJECTS_CHANNELS, OBJECT_WORDS, type ObjectName } from './meta.js';

/** Plural endings: their stems may also name an object (`pens` → pen). */
const PLURAL: ReadonlyArray<[RegExp, string]> = [[/ies$/, 'y'], [/es$/, ''], [/s$/, '']];
/** Other endings: their stems only look up `OBJECT_WORDS` (`booking` is not a book). */
const VERBAL: ReadonlyArray<[RegExp, string]> = [[/ing$/, ''], [/ed$/, ''], [/er$/, '']];

/** A word's stems: the suffix removed, then the stem with a final `e` and with a doubled consonant undone (`writing` → write, `planner` → plan). */
function stems(w: string, rules: ReadonlyArray<[RegExp, string]>): string[] {
  const out: string[] = [];
  for (const [re, to] of rules) {
    if (!re.test(w)) continue;
    const s = w.replace(re, to);
    if (s.length < 2) continue;
    out.push(s, `${s}e`);
    if (/([b-df-hj-np-tv-z])\1$/.test(s)) out.push(s.slice(0, -1));
  }
  return out;
}
const isObject = (w: string): w is ObjectName => (OBJECTS as readonly string[]).includes(w);
function listed(w: string): ObjectName | undefined {
  for (const o of Object.keys(OBJECT_WORDS) as ObjectName[]) if (OBJECT_WORDS[o].includes(w)) return o;
  return undefined;
}

/**
 * The object a tool's kind names: an object's own name (or its plural) anywhere in the kind,
 * else the first word, in order, that `OBJECT_WORDS` lists (with simple English endings).
 */
export function objectFor(kind: string): ObjectName | undefined {
  const words = kind.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  for (const w of words) for (const f of [w, ...stems(w, PLURAL)]) if (isObject(f)) return f;
  for (const w of words) for (const f of [w, ...stems(w, PLURAL), ...stems(w, VERBAL)]) {
    const o = listed(f);
    if (o) return o;
  }
  return undefined;
}

/** A group name from a field: a string or number, or the first non-empty one of a list. */
function nameOf(v: unknown): string | undefined {
  const first = Array.isArray(v) ? v.find((x) => (typeof x === 'string' && x.trim()) || typeof x === 'number') : typeof v === 'string' ? v.split(',')[0] : v;
  if (typeof first === 'number' && Number.isFinite(first)) return String(first);
  return typeof first === 'string' && first.trim() ? first.trim() : undefined;
}

export const OBJECTS_KIND: IdentityKind = {
  channels: OBJECTS_CHANNELS,
  everywhere: false,
  groupsOf(item, o) {
    const own = nameOf(item[o.groupsField ?? 'owner']);
    return own ? { groups: [own], primary: true } : { groups: [], primary: false };
  },
  fieldsOf: (_item, p) => ({ group: p.plate }),
  fixedOf(item, o, warn) {
    const v = item[o.kindField ?? 'kind'];
    const raw = Array.isArray(v) ? v.filter((x) => typeof x === 'string').join(' ') : v;
    if (raw === undefined || raw === null || raw === '') return {};
    if (typeof raw !== 'string') {
      warn({ code: 'SGS0910', message: `kind ${JSON.stringify(raw)} is not text; the object is chosen freely`, where: { kind: String(raw) } });
      return {};
    }
    if (!raw.trim()) return {};
    const object = objectFor(raw);
    if (!object) warn({ code: 'SGS0910', message: `kind \`${raw}\` names no object (${OBJECTS.join(', ')}); the object is chosen freely`, where: { kind: raw } });
    return object ? ({ object } as Params) : {};
  },
};
