# Illustrated identity sets: design

*2026-12-05 · issue [#27](https://github.com/thorwhalen/sigilsmith/issues/27) · research: [synthesis](../research/illustrated-identity/synthesis.md), [prior art](../research/illustrated-identity-prior-art.md), [home](../research/illustrated-identity-home.md) · extends [proposal.md](proposal.md)*

## What it adds

Cartoon people, buildings and objects that read at 24 to 128 px, drawn from declared parameter spaces, plus the tooling that keeps a population of them distinct. Three layers, each usable without the next:

| Layer | Where | Runs in | What it does |
|---|---|---|---|
| Identity maths | `src/identity/` → `sigilsmith/identity` | browser and Node, no dependencies | channels, distance, near-duplicates, maximin `assign`, `capacity`, `setReport` |
| Kit renderer | not built (see below) | browser and Node | planned: renders a part kit (DiceBear-schema subset + `x-` sidecar) with sigilsmith's RNG. v1 generators draw their own parts in code; a shared renderer earns its place when a second art style (another kit) arrives |
| Generators | `src/extras/{people,buildings,objects}/` → `people@1`, `buildings@1`, `objects@1` | browser and Node, lazy subpaths | each declares its channels and draws from its kit |
| Builder surface | `src/node/` operations (CLI and MCP) + `skills/sigilsmith/references/identity-sets.md` | Node | analyse a set of items, propose a mapping, assign and persist identities, report distinctness, render a contact sheet |

The kernel (`src/index.ts`) does not change.

## Seams

1. **The channel table** (per generator, in `meta.ts`): name, kind (`colour`, `category`, `ordinal`, `set`), levels, role (`identity` or `encode`), weight, `minPx`. Everything in the identity layer reads only this. A new generator plugs in by declaring one.
2. **The kit** (per generator major): frozen part data. Another art style is another kit and another major, with the same renderer.
3. **The assignment registry** (per app): a JSON file next to the config, `{ assigner, groups: { <group>: <colour> }, entries: { <generator ref>: { <key>: { identity, probe, ok? } } } }`, one file for every illustrated generator so a group has one colour on its building and on its members. Per generator, an `IDENTITY_KINDS` entry (`src/node/identity.ts`) says where an item's groups come from and which fields to hand the generator. The default store is that file; an app can keep the same records elsewhere. The registry is what makes "adding items never changes existing ones" true; rendering stays a pure function of stored params.
4. **The mark** (custom images): a frozen `markCustom` wrapper applied wherever a display `src` is made for a `source: 'custom'` record, with no option to disable it. Scope: user uploads only (`origin: 'upload'`), not an app's own pictures (decided on #27, option A). Its choke point, `displaySrc(record)` (`src/display.ts`), is built (0.9.0): `deliver`, the React adapter and the targets read a record's image only through it.

## Channel roles (from the research)

- **Identity** (never changes once assigned): hair or headwear silhouette, hair colour, top colour (when the scarf or ring carries meaning), facial hair, bold glasses, face shape; brows, eyes and small accessories only at 64 px and up.
- **Encode** (may change with memberships): one large colour area outside the face for the primary group (≤ 7 colours, checked under colour-blind simulation), up to 3 secondary-group pips at 32 px; a role on a silhouette outside the face (prop, collar or badge shape).
- **Neither**: skin tone (sampled uniformly over a documented scale, for representation; weight kept low), expression (fixed per kit).
- An item involved in several groups keeps one face everywhere; only its group marks differ.
- A group's colour is the same on its building and on its members.

## Distinctness

`distance` is a weighted mean of per-channel differences (colour: worst-case ΔEOK across normal, deutan and protan vision, over τ = 0.1); a pair is a near-duplicate when fewer than 2 salient channels clearly differ at the smallest size the app renders. `assign` tries seeded candidates (`maximin@1`) and takes the first that is clear of every stored identity; `capacity` says up front whether a population fits (Singleton bound) and what plain hashing would cost (birthday estimate). Calibration of the weights against renders (blurred ΔEOK at 32 px) is part of each generator's tests.

## Versioning

- `maximin@1` (the candidate sequence) is frozen once released: stored `probe` values must keep reproducing their params.
- A kit generator's major = renderer + kit content + style constants. New parts, new weights or a new channel order = a new major.
- Goldens: per generator, a seed matrix covering every slot and tier; the identity layer has its own golden of candidates for fixed keys.

## Build order

1. `sigilsmith/identity` (done in this branch: channels, distance, assign, capacity, report, tests).
2. Art direction (visual-design options, then a choice), then `src/kit/` and `people@1` with an in-house flat-colour kit.
3. Builder operation: `identity` (assigns, writes the registry with `write`, and reports distinctness and capacity); the contact sheet is `preview`. Done in 0.6.0, with `people@1` and `buildings@1`.
4. `buildings@1` (floors × bays, size class, sign), done in 0.6.0. `objects@1`, done in 0.7.0: twelve objects drawn in-house in the sticker style (no vendored emoji, so one style across the three), on a rounded-square plate; identity is object, body colour, tilt and a tag from 48 px. A tool's kind can fix the object through `IdentityKind.fixedOf` (assignment's `fixed`), which costs a channel: at 24 px about 3 tools per kind keep two clear differences. The drawing helpers the sticker generators share live in `src/extras/_shared/sticker.ts` (frozen with them).
5. `markCustom` and its check. The choke point `displaySrc` landed in 0.9.0; the mark itself did not. A first cut (an SVG derivative stored next to the upload) was stopped by review: the browser would write SVG into the app's store, which the upload endpoint is told to refuse (and accepting it at a fixed key reopens stored XSS); records with no `origin` (written before 0.3) would fail open; the mark rested on record fields the client saves; and `<Sigil objectPosition>` can crop a single corner badge away. The next cut should make the derivative a raster (canvas in the browser, the `rasterize` seam in Node) or have the server build it, mark every `source: 'custom'` record whose `origin` is not `adopted`, derive the derivative's address from `contentId`, and validate `markRecord`'s fetched bytes against `contentId`.

## Open questions

1. ~~Does the custom mark apply to an app's own pictures (`pictureRecord`) or only to user uploads?~~ Decided on #27: uploads only.
2. Which art direction (in-house flat colour, a CC0 remix, or commissioned)? Decided after the mock-ups and a design review.
3. Where the registry lives for apps that already have a store (config file by default).
