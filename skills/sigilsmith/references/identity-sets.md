# Illustrated identity sets: people and their groups that stay distinct

Use this when the items are people-like (agents, users, members, characters) and a view shows many of them small: an org chart, a roster, an assignee column. `people@1` (an extra, outside the kernel) draws a friendly cartoon bust, `buildings@1` draws a group (a team, a department) as a building in the same style; `sigilsmith identity` gives every item a look that differs clearly from every other one, and keeps it.

Research behind every rule here: `docs/research/illustrated-identity/` in the sigilsmith repo (synthesis first).

## 1. Situation analysis: what do the items carry?

List the item attributes, then sort them:

| Attribute kind | Example | Where it goes |
|---|---|---|
| Who the item is (stable, unique) | its id | **identity**: the face (hair or headwear, hair colour, top, beard, glasses, face shape, and from 48 px an accessory). Assigned once, never changes. |
| What it belongs to, primary | its home team | **group**: the plate colour (6 colours, colour-blind checked). Only when the item really has a home: an alphabetical team list has no primary (use `--home-field`). |
| What else it belongs to | other teams | **groups**: ring arcs (3 shown at detail 1, 5 above) |
| In every group | a shared reviewer | `group: "all"`: neutral plate, ring of every colour. `identity` sets it when an item lists every group. |
| A role | lead, reviewer | **role**: a badge at the top left (`star`, `shield`, `diamond`) |
| Anything else | seniority, mood | the label beside the image, not the image |

Rules that come from face-perception research, not taste:

- **Never put meaning on the face.** Hair is the strongest identity cue; changing it to show a new role makes the person unrecognisable. Skin tone is representation only (sampled across the population), never a code. Expression is fixed.
- **Six group colours.** That is what stays apart for colour-blind viewers. With more groups than that, colour the level above (departments over teams) and let the buildings and the names tell the teams apart; SGS0903 warns when colours would be shared.
- **Membership is not a hierarchy.** An item may be in several groups; give `groups` primary first. One item keeps one face in every group it appears in; only the group marks differ. Do not label copies as copies.
- **Below about 48 px only hair silhouette, colours, beard and bold glasses read.** Hashing alone gives look-alikes: among 1,000 hashed people at 24 px, expect hundreds of near-identical pairs. That is why identities are assigned, not hashed. How many fit with two clear differences each: about 160 at 24 px, 480 at 32 px, 1,900 from 48 px (the accessory counts there). Past that, show the name beside the face.

## 2. Assign and keep

```bash
npx sigilsmith identity agents.json --groups-field teams --home-field home --role-field role --at-px 24 --write --json
npx sigilsmith identity teams.json --generator buildings@1 --write --json
npx sigilsmith identity tools.json --generator objects@1 --kind-field kind --at-px 48 --write --json
```

- People: reads an array of items with a key (`--key-field`, default `id`), groups and an optional role. The plate is the first group, or, with `--home-field`, the item's home group; an item with no home gets a neutral plate and every group as an arc. An item in every known group gets `all`.
- Buildings: one item per group, keyed by the group's name (the same names the people use), with `members` (a count or the member list) and `name` (the sign). Its plate is its own group colour.
- Tools: one item per tool with its owner group (`--groups-field`, default `owner`) and its kind (`--kind-field`, default `kind`). The kind chooses the object when one of its words names one (`search_docs` → magnifier, `sendEmail` → envelope, `cron-schedule` → clock; SGS0910 when none does), and the search picks body colour, tilt and tag around it. A tool without an owner gets a neutral plate. The kind decides only for a new tool: a stored look never changes. Fixing the object costs a channel: at 24 px about 3 tools of one kind keep two clear differences (18 tools in all), from 48 px about 12 per kind (72 in all), so pass `--at-px` for the size the app really uses, and show names in lists. SGS0905 flags each crowded tool; the `capacity` figure covers the whole set, not one kind.
- Writes `sigilsmith.identities.json` (commit it): each group's colour, first seen first, shared by every generator, and each item's identity code per generator. Run people first (or one file with both), so groups get their colours in the order members name them. Rerunning only adds: existing looks and group colours never change. Plates and arcs are meaning, so they follow membership: a member of every group loses `all` when a new group appears that it is not in.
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

`people@1` reads the inputs `identity`, `group`, `groups` (as `also`) and `role` by default; `objects@1` reads `identity` and `group`; `buildings@1` reads `identity`, `group`, `members` and `name`, and its size class comes from `members` (house below 5, shop below 10, office below 30, then tower; the thresholds are params). `detail` is chosen per surface, never from the pixel size inside the generator: 1 for 47 px and below (lists), 2 for 48 to 95 px, 3 for 96 px and up. An item without an identity code still gets a stable face from its key; it is just not guaranteed distinct.

In code, the identity tools are a separate subpath (about 3 kB gzip, no dependencies), so a browser app can assign a newcomer itself:

```ts
import { assign, formatCode, parseCode } from 'sigilsmith/identity';
import { PEOPLE_CHANNELS } from 'sigilsmith/extras/people/v1';

const identityChannels = PEOPLE_CHANNELS.filter((c) => c.role === 'identity');
const peers = existing.map((e) => parseCode(e.identity));
const a = assign(newKey, identityChannels, { peers, atPx: 24, minSalientDiffs: 2 });
const identity = formatCode(a.params, identityChannels); // persist it with the item
```

For a tool, let its kind fix the object (`objectFor` is in a light module without the drawing code):

```ts
import { objectFor } from 'sigilsmith/extras/objects/kind';
import { OBJECTS_CHANNELS } from 'sigilsmith/extras/objects/v1';

const object = objectFor(tool.kind); // 'magnifier' for 'search_docs', undefined if no word matches
const channels = OBJECTS_CHANNELS.filter((c) => c.role === 'identity');
const a = assign(tool.id, channels, { peers, atPx: 48, ...(object ? { fixed: { object } } : {}) });
```

## 4. Check what you get

- The plate's shape tells the kinds apart at any size: a person on a circle, a group on an arch, a tool on a rounded square, each in its group's colour.
- `npx sigilsmith preview --generators people@1` for the contact sheet (16 to 128 px, light and dark).
- Look at it at the size the app uses. Every pair should differ in hair silhouette or a large colour at a glance.
- `setReport(list, channels, { atPx })` in code gives the same numbers as the command's `report`.

## Not yet

A user's upload always shows with a mark (a round upload badge, `mark@1`): show any record through `displaySrc(record)` (or `<Sigil>`, `deliver`, `mediaArtwork`, which do), never through `record.url`. An app's own pictures (`pictureRecord`, `adoptImage`) are not marked. Uploads stored before 0.9 show the generated sigil until `markRecord(record, { store })` gives them their marked copy (run it once per record and save the result).
