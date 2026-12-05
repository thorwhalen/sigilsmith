# Illustrated identity sets: people (and soon buildings and tools) that stay distinct

Use this when the items are people-like (agents, users, members, characters) and a view shows many of them small: an org chart, a roster, an assignee column. `people@1` (an extra, outside the kernel) draws a friendly cartoon bust; `sigilsmith identity` gives every item a face that differs clearly from every other one, and keeps it.

Research behind every rule here: `docs/research/illustrated-identity/` in the sigilsmith repo (synthesis first).

## 1. Situation analysis: what do the items carry?

List the item attributes, then sort them:

| Attribute kind | Example | Where it goes |
|---|---|---|
| Who the item is (stable, unique) | its id | **identity**: the face (hair or headwear, hair colour, top, beard, glasses, face shape, and from 48 px an accessory). Assigned once, never changes. |
| What it belongs to, primary | its home team | **group**: the plate colour (6 colours, colour-blind checked) |
| What else it belongs to | other teams | **groups**: ring arcs (3 shown at detail 1, 5 above) |
| In every group | a shared reviewer | `group: "all"`: neutral plate, ring of every colour. `identity` sets it when an item lists every group. |
| A role | lead, reviewer | **role**: a badge at the top left (`star`, `shield`, `diamond`) |
| Anything else | seniority, mood | the label beside the image, not the image |

Rules that come from face-perception research, not taste:

- **Never put meaning on the face.** Hair is the strongest identity cue; changing it to show a new role makes the person unrecognisable. Skin tone is representation only (sampled across the population), never a code. Expression is fixed.
- **Membership is not a hierarchy.** An item may be in several groups; give `groups` primary first. One item keeps one face in every group it appears in; only the group marks differ. Do not label copies as copies.
- **Below about 48 px only hair silhouette, colours, beard and bold glasses read.** Hashing alone gives look-alikes: among 1,000 hashed people at 24 px, expect hundreds of near-identical pairs. That is why identities are assigned, not hashed. How many fit with two clear differences each: about 160 at 24 px, 480 at 32 px, 1,900 from 48 px (the accessory counts there). Past that, show the name beside the face.

## 2. Assign and keep

```bash
npx sigilsmith identity --items agents.json --groups-field teams --role-field role --at-px 24 --write --json
```

- Reads an array of items with a key (`--key-field`, default `id`), groups (primary first) and an optional role.
- Writes `sigilsmith.identities.json` (commit it): each item's identity code and each group's colour, both in first-seen order. Rerunning only adds: existing faces and group colours never change.
- Output per item: `fields` to hand the generator (`identity`, `group`, `groups`, `role`), whether it is new, and its nearest neighbour. `report` gives the minimum distance and the near-duplicate pairs; `capacity` says whether the population fits at that size at all.
- Diagnostics: SGS0905 (crowded: no candidate kept two clear differences), SGS0907 (more items than the space holds at this size), SGS0903 (more groups than colours). The fixes: render larger, lower `--min-salient-diffs` to 1, or show the name beside the image.

## 3. Wire the generator

Put the fields on the items (from the registry, or by merging the command's output), then in the config:

```json
{
  "policy": { "rules": [{ "when": { "type": "agent" }, "use": "people@1" }] },
  "generators": { "people@1": { "params": { "detail": 1 } } }
}
```

`people@1` reads the inputs `identity`, `group`, `groups` (as `also`) and `role` by default. `detail` is chosen per surface, never from the pixel size inside the generator: 1 for 47 px and below (lists), 2 for 48 to 95 px, 3 for 96 px and up. An item without an identity code still gets a stable face from its key; it is just not guaranteed distinct.

In code, the identity tools are a separate subpath (about 3 kB gzip, no dependencies), so a browser app can assign a newcomer itself:

```ts
import { assign, formatCode, parseCode } from 'sigilsmith/identity';
import { PEOPLE_CHANNELS } from 'sigilsmith/extras/people/v1';

const identityChannels = PEOPLE_CHANNELS.filter((c) => c.role === 'identity');
const peers = existing.map((e) => parseCode(e.identity));
const a = assign(newKey, identityChannels, { peers, atPx: 24, minSalientDiffs: 2 });
const identity = formatCode(a.params, identityChannels); // persist it with the item
```

## 4. Check what you get

- `npx sigilsmith preview --generators people@1` for the contact sheet (16 to 128 px, light and dark).
- Look at it at the size the app uses. Every pair should differ in hair silhouette or a large colour at a glance.
- `setReport(list, channels, { atPx })` in code gives the same numbers as the command's `report`.

## Not yet

`buildings@1` (groups as buildings: size class from member count, roof in the group colour, a name sign at 64 px and up), `objects@1` (tools as framed objects) and a non-removable mark for user-supplied images are designed (`docs/design/illustrated-identity.md`) and come next.
