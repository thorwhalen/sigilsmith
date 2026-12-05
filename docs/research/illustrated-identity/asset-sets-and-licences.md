# Asset sets, composable generators and licences for illustrated identity sets

Research theme 1 for [thorwhalen/sigilsmith#27](https://github.com/thorwhalen/sigilsmith/issues/27). Dated 2026-12-05. Counts marked "computed" were measured by downloading the public definition files or git trees on that date; counts marked "estimate" are mine. Not legal advice.

## Summary and recommendation

- **The best raw material is DiceBear's style definitions, not its runtime.** Since DiceBear 10/11 every style is a plain JSON file in a separate public repository (`dicebear/styles`), validated by a published JSON Schema (`dicebear/schema`, MIT). A definition holds SVG path trees per component variant, named colour palettes with contrast constraints, and `meta.license` including a ready-made credit sentence [1][2][3]. A small TypeScript renderer of that format (the format is documented; the reference core is MIT) can live in an extra package and stay out of the sigilsmith kernel. This is the reuse path for "composable face parts" outside DiceBear's runtime.
- **The CC0 licence group has grown.** DiceBear's licence page today lists 50 CC0 styles, 14 CC BY 4.0, 1 MIT and 4 under the artist's own terms (69 in all) [4]. The earlier survey recorded 42 / 14 / 1 / 4 (61 in all) on 2026-11-14; the difference is new CC0 styles added since, so the allow-list must be regenerated from the definitions' `meta.license`, never hard-coded.
- **Candidates that meet "at least 1,000 clearly distinguishable people, diverse skin tones, CC0":** `jonna` (13 slots, 8 skin tones, about 6.4e11 raw combinations, bust, CC0), `pixel-art` (8 skin tones, about 1.2e9, but pixel style), `open-peeps` (5 skin tones, about 3.7e5 raw head/expression/facial-hair/accessory combinations, hand-drawn, CC0), `lorelei` (about 2.9e8, line style, single default skin colour, CC0) and `notionists` (about 2.5e11, monochrome line art with no skin slot, CC0) (all computed from the definitions [5]). I did not look at rendered output of `jonna`, so "game quality, friendly" is unverified for it; render a 200-seed contact sheet before choosing.
- **Bundle:** the CC0 definitions (`jonna`, `open-peeps`, `lorelei`, `notionists`, `pixel-art`, `skyline`) and Fluent Emoji (MIT) for objects, buildings and role icons. **Optional peer / separate package with credits mechanism:** CC BY styles (`micah`, `toon-head`, `big-ears`, `personas`, `miniavs`, `adventurer`), Twemoji (graphics CC BY 4.0), game-icons.net (CC BY 3.0), Noto Emoji (Apache-2.0, needs a NOTICE). **Avoid in the MIT package:** CC BY-SA sets (OpenMoji), anything GPL (Liberated Pixel Cup layers), and the artist-terms styles (`avataaars`, `bottts`).
- **Buildings are the thin spot.** No CC0 parametric SVG building kit was found. The usable items are DiceBear `skyline` (CC0 city silhouette), building emoji in Fluent/Noto/Twemoji, and bitmap pixel-art packs. The recommendation is a small in-house parametric building generator (a seam in the proposed extra), with the emoji set as the fallback.
- **For a person item, distinguishability beats combinatorics.** A raw product of variant counts says nothing about whether two seeds look different (see Terminology). The in-house cut-out package already measures this with a silhouette IoU test, which is reusable as a test, not as an asset.

## What already exists (in-house)

Two in-house packages were read (README, structure, selected modules). Facts here are from their own source (both are public in-house packages); this section describes their mechanisms.

- **A cut-out character package (MIT, Python).** It wraps DiceBear avatars (default `lorelei`, chosen because it is the only CC0 human style shaped like a head-and-shoulders bust) as one head part and fills the rest of a rig from defaults. Reusable ideas, none of them assets:
  - A **per-style licence table as data** (style to licence, author, source URL, credit text) with a refusal rule: a style missing from the table is "unverified" and is refused, not assumed permissive. It encodes the same four-way split as the DiceBear licence page and a gate that stops a CC BY style being used without an acknowledged attribution duty. This is the mechanism sigilsmith's extra should copy (see Licence mechanics).
  - **Palette swapping by role**: colour roles (skin, hair, clothing) are recorded at the source as `{literal colour: role}` per part, and a recolour pass rewrites the literals. Keyed per part because one literal can mean two things in two drawings. This is exactly what a skin-tone and hair-colour diversity layer needs when a part set ships fixed colours.
  - A **silhouette distinctiveness test** (render solid black, compare two figures by IoU after centring; low IoU means distinct), usable as the "clearly distinguishable" check over a sample of seeds.
  - A parametric **9-shape mouth set** and **expression axes** (offsets over a neutral rest) for animation; not needed for static identity images.
  - A small procedural body and face factory (4 hair styles by 3 lengths, an 8-value skin ramp, 6 hair tones, 5 palette roles). It is too small for 1,000 distinct people and not "game quality" art. It is a fallback only.
  - No licensed art that sigilsmith could reuse was found there beyond what it fetches from DiceBear; its own drawn parts are recorded as CC0 factory output (the package's MIT licence covers the code).
- **A browser face-detection package (MIT; MediaPipe models Apache-2.0).** It detects faces in photos; it generates nothing. What is reusable is vocabulary: named keypoints (eyes, nose tip, mouth centre and corners, ears) and the 52 blendshape names, which can name the slots of a face-part model. No assets.
- **Precedent for Fluent Emoji (MIT) as an art source** already exists in an in-house app, so the licence has been vetted once in this ecosystem.

## DiceBear styles in detail

Method: the definition JSON of each style was downloaded from the public styles repository on 2026-12-05 and parsed; slot counts are the number of named variants per component, combinations are the raw product of variant counts (an upper bound: ignores per-component `probability`, colours, and `hides` rules). Licences are from `meta.license` of each file and cross-checked against the licence page [2][4].

| Style | Licence | Slots (variants) | Skin tones in definition | Raw combos (computed) |
|---|---|---|---|---|
| jonna | CC0 1.0 | bust 3, clothes 29, details 8, earrings 5, eyebrows 6, eyes 10, facialHair 8, glasses 6, hair 47, head 5, hearingAid 2, mouth 17, nose 8 | 8 (`#7d4a38` to `#fccca6`) | 6.4e11 |
| notionists | CC0 1.0 | beard 12, clothes 25, clothesGraphic 3, eyebrows 13, eyes 5, gesture 10, glasses 11, hair 64, head 1, mouth 30, nose 20 | none: colours are `ink` and `paper` only | 2.5e11 |
| lorelei | CC0 1.0 | beard 2, earrings 3, eyebrows 13, eyes 24, freckles 1, glasses 5, hair 48, hairAccessories 1, head 4, mouth 27, nose 6 | 1 default (`#ffffff`; colours are options) | 2.9e8 |
| open-peeps | CC0 1.0 | accessories 8, expression 30, facialHair 16, head 48 (hairstyles with head), mask 2 | 5 (`#ffdbb4` to `#694d3d`), 10 hair-contrast, 7 clothing | 3.7e5 |
| pixel-art | CC0 1.0 | accessories 4, beard 8, clothes 22, eyes 12, glasses 14, hair 45, hat 10, mouth 23 | 8 (`#ffdbac` to `#8d5524`) | 1.2e9 |
| big-ears | CC BY 4.0 | details 6, ears 8, eyes 32, frontHair 12, hair 40, head 10, mouth 38, nose 12, sideburns 7 | 5 | 2.4e10 |
| adventurer | CC BY 4.0 | details 4, earrings 6, eyebrows 15, eyes 26, glasses 5, hair 45, head 1, mouth 30 | 4 (`#763900` to `#f2d3b1`) | 6.3e7 |
| croodles | CC BY 4.0 | beard 5, eyes 16, head 8, mouth 18, mustache 4, nose 9, top 29 | none (single `base`) | 1.2e7 |
| micah | CC BY 4.0 | clothes 3, earrings 2, ears 2, eyebrows 4, eyes 5, facialHair 2, glasses 2, hair 8, head 1, mouth 8, nose 3 | not named `skin` (a 3-value `base` colour; role unverified) | 1.8e5 |
| personas | CC BY 4.0 | clothes 4, eyes 6, facialHair 6, hair 20, mouth 7, nose 3 | 7 (`#623d36` to `#eeb4a4`) | 6.0e4 |
| big-smile | CC BY 4.0 | accessories 8, eyes 8, hair 13, head 1, mouth 8 | 8 (`#ffe4c0` to `#643d19`) | 6.7e3 |
| miniavs | CC BY 4.0 | blush 1, body 2, eyes 3, glasses 1, hair 9, head 3, mouth 2, mustache 4 | 3 | 1.3e3 |
| toon-head, dylan, fun-emoji | CC BY 4.0 | dylan: hair 12, mood 7 (84 combos), 2 skins; fun-emoji: eyes 15, mouth 15 (225); toon-head not tabulated | | |
| avataaars, bottts | artist's own terms ("free for personal and commercial use") [4] | avataaars: top 34, clothes 9, graphics 10, eyes 12, mouth 12, brows 13 and more; 7 skin values incl. yellow and orange | 7 | 2.0e8 (avataaars) |
| skyline | CC0 1.0 | tower 16, facade 7, layout 5, blockLeft 10 (blockRight aliases blockLeft) | n/a | about 5.6e3 before colours (estimate) |

Findings:

1. **Skin range.** The widest explicit ranges among CC0 sets are `jonna` and `pixel-art` (8 values, dark to light). `open-peeps` has 5 and, per the style page, "five options per colour" [6]. `notionists` has no skin slot: skin tone is only the paper colour, a weak signal. `lorelei` takes colour as an option, so diversity is parametric, not enumerated; whether it renders a dark skin well is unverified. Skin tone must be a **separate axis in sigilsmith's config** (a ramp or an explicit list), not left to the seed alone, if diversity is a requirement.
2. **Reuse outside DiceBear's runtime.** The definition schema lists: `canvas` (size and root element tree), `components` (named SVG variants; one variant is chosen by a seeded PRNG; a variant may hide other components; `extends` makes an independently randomised alias), `colors` (palettes with `notEqualTo`, `contrastTo`, `minContrast`), `attributes`, `meta`. Only a safe subset of SVG is permitted (no event handlers, external references or CSS injection) [3]. That makes the definitions data a TypeScript renderer can consume without importing DiceBear. I did not verify the exact placement rule of components inside `canvas`; read the definition-schema documentation page before writing the renderer (the schema repository fetch timed out once).
3. **Same CC0 art, two routes.** `open-peeps` and `notionists` exist upstream as Figma/Gumroad kits by their artists; DiceBear's JSON is the only machine-readable, seed-ready form found for either.
4. **Maintenance.** The `dicebear/dicebear` repository was pushed on 2026-12-03 (10.2k stars), `dicebear/styles` on 2026-12-02 [7][2]. The main repository describes DiceBear 11 and 69 styles [7]. `dicebear/styles` reports licence "NOASSERTION" on GitHub because its `LICENSE.md` is a per-style table; the build scripts and shims are MIT [2][8].
5. **Combination counts are not comparable across sources.** The artist's Open Peeps page states "over 584,688 possible combinations" and CC0 [9]; my computed product for the DiceBear port is lower (3.7e5) because the port differs in slots; treat both as non-comparable.

## Artist kits (Open Peeps, Humaaans, Avataaars, Notion-style)

- **Open Peeps (Pablo Stanley).** CC0, public domain, no attribution requirement stated, SVG and PNG downloads, mix-and-match components for Sketch, Figma, XD [9]. Verdict: bundle through DiceBear's CC0 definition (already seed-ready); the original kit is study only.
- **Humaaans (Pablo Stanley).** CC0; mix-and-match people (hairdos, tops, pants), free positioning, swappable scenes; distributed through Gumroad and Blush; no part counts on the page [10]. Full-body flat people, not a face/bust. I found no machine-readable seed-ready version; verdict: study only (a possible group-scene source).
- **Avataaars (Pablo Stanley).** Terms are "free for personal and commercial use" on the artist's own page, which DiceBear lists as not CC [4]. The page itself could not be read (the certificate had expired at fetch time), so the exact wording is unverified. In-house code already refuses to relabel these as a CC licence. Verdict: avoid in the MIT package; the many `avataaars` React forks inherit the same terms [uncertain: forks not inspected].
- **Notion-style avatars.** DiceBear `notionists` is a CC0 remix of Zoish's Notionists [4]. A separate app, `Mayandev/notion-avatar`, states MIT code and CC0 assets (README), 3.2k stars, pushed 2026-10-30 [11]; part counts were not verified (a secondhand listing claims 200+ components). Verdict: study only; `notionists` via DiceBear covers it.
- **unDraw** is a trap to note: its licence forbids repackaging illustrations into packs, building integrations around them, and ML use, so it cannot be shipped in an npm package [12]. Avoid.
- **Bottts** (robots): same artist-terms as Avataaars [4]; not a person set anyway.

## Emoji and icon sets (people with skin tones, tools, objects)

Counts are computed from each repository's git tree on 2026-12-05.

- **Microsoft Fluent Emoji** [13]. MIT (repository licence). 1,595 emoji folders; 3,145 SVG files in `Flat`, 3,145 in `Color`, 1,595 in `High Contrast`, plus `3D` PNGs; people emoji have six tone folders (Default, Light, Medium-Light, Medium, Medium-Dark, Dark); median flat SVG about 5.0 kB. Last push 2026-08-24, not archived (98 open issues on the page, so slow maintenance). The folders include House, Houses, Office building, Factory, Hospital, School, Bank, Castle, Department store, Hut, Hotel, Hammer, Wrench, Microscope, Briefcase, Laptop, Gear, Stethoscope. The 3D set is PNG, so not vector. Verdict: **bundle** a curated subset (a mapping from item kind to emoji), subset it to keep size small. It is not a source of 1,000 distinct people (emoji people are roles by gender by tone, a few hundred at most; estimate).
- **Twemoji, community fork `jdecked/twemoji`** [14]. Code MIT, graphics CC BY 4.0; v17.0 (npm 17.0.3), pushed 2026-06-01. 4,009 SVGs, 2,060 with skin-tone modifiers, median about 2.0 kB. Credit "a mention in a README or an About section or footer" is accepted by the project. Verdict: **optional peer**, with credit text emitted by the package.
- **Noto Emoji** [15]. Tools and most images Apache-2.0, fonts SIL OFL 1.1, flags public domain or exempt; `2D/svg` has 3,751 SVGs, 2,045 with tone modifiers; pushed 2026-10-26. Apache-2.0 asks for the licence text and notices, no per-use credit. Verdict: **optional peer** (or bundle with a NOTICE file).
- **OpenMoji** [16]. Graphics CC BY-SA 4.0, code LGPL-3.0; 4,570 colour SVGs, 2,045 with tones; pushed 2026-12-02; credit requested with a suggested line. Verdict: **avoid in the MIT package**; if wanted, a separate package carrying its own licence.
- **game-icons.net** [17]. CC BY 3.0, about 4,180 icons by roughly 40 authors (my sum of the per-author table), monochrome SVG (recolourable), suggested credit "Icons made by {author}. Available on https://game-icons.net"; repo `game-icons/icons` pushed 2026-04-23. Per-author credit means credits must be generated per icon used. Verdict: **optional peer** for tools and objects, with a credits function; style is fantasy/game, not friendly.
- **Icon libraries** (Lucide, Phosphor, Tabler, Iconify) are already covered by the existing generator survey and are outline icons, not illustrated.

## Game asset sets (Kenney, Liberated Pixel Cup, OpenGameArt)

- **Kenney.** The support page states all game assets on the asset pages are CC0, credit optional [18]. The Toon Characters 1 pack is listed as CC0, 270 assets, released 2019-09-26; the page does not say whether the files are SVG or PNG [19]. The 2D category lists Tiny City, Tiny Town, Tiny Factory and Tiny Farm (names only; contents unverified) [20]. Kenney's packs are in general bitmap or 3D model packs (estimate; not checked per pack). The page does not address redistribution as a standalone asset, so the pack's own licence file should be read per pack. Verdict: **study only**; CC0 so legally the safest, but mostly raster, which does not fit "rendered as SVG".
- **Liberated Pixel Cup / Universal LPC Spritesheet Character Generator.** Generator code GPL-3.0; each art layer is under one or more of CC0, CC BY-SA, CC BY, OGA-BY, GPL; the project calls CC BY-SA "the most restrictive licence for any art supplied by this generator" and ships `CREDITS.csv` plus a licence-sheet export; it recommends CC0/OGA-BY only for DRM-protected storefronts. Pixel-art 64x64 frames; repository very active (pushed 2026-12-05, 2,252 stars) [21]. Verdict: **avoid** bundling (mixed copyleft layers, pixel style); **study** the per-layer credits export as a model for a credits mechanism.
- **OpenGameArt.** A search surfaced CC0 items: an isometric house pack (pixel-art, 3 themes), "Building isometric art in vectors" (CC0, SVG and PDF, tutorial-grade), "Isometric Village Builder" (32x32 pixel), and SVG offices whose licence line lists CC BY 3.0, CC BY 4.0 and CC0 [22]. The OpenGameArt pages and its FAQ returned HTTP 403 when opened directly, so licences, formats and quality are from search snippets and unverified. Verdict: **study only**.

## Buildings

- Found and checked: DiceBear `skyline` (CC0, DiceBear original, 100x100 canvas; tower 16, facade 7, layout 5, block 10) [2][5], a city silhouette useful for "group of items". Fluent Emoji (MIT) and Noto and Twemoji buildings (list above) are single, friendly, flat buildings with consistent style.
- Found by search, not opened: an OpenGameArt CC0 SVG isometric tower block on FreeSVG, pixel isometric packs [22]. Paid kits (a marketplace isometric city kit) and a "3D isometric building" listing that requires attribution were noted and excluded [22].
- **Procedural generators:** one search for an npm package generating building facades as SVG found none; it surfaced generic SVG builders, the city generators `citygen` and `gen-city`, and browser tools for dwellings and mansions whose licences I did not check [23]. This is one search, not exhaustive. Verdict for a "house/tower/shop" generator: **build a small parametric one** (base volume, roof type, window grid, door, sign or awning from item metadata, palette from the hash), because nothing permissive and ready was found; it is also the part where sigilsmith's feature-driven approach fits best.

## Recent parametric avatar generators (2024-2026)

Evidence is from one search plus direct repository reads; I could not confirm release dates for most.

- **DiceBear 11** (MIT code, per-style licences) is the live reference, with definitions as data [7].
- **Blobz** (`lirena00/blobz`): MIT, deterministic SVG faces from a name or ID, framework-free core (`@blobz/avatar-core`), React component, shadcn registry, hand-design studio; 79 commits, 69 stars; an optional paid hosted API [24]. Verdict: study only (its art style is abstract blob-faces; not checked against "friendly human").
- **cast-avatar** (npm): dependency-free typed SVG generator with portrait, cartoon and bot styles; licence not seen [25]. Verdict: unverified.
- **Mayandev/notion-avatar**: above [11].
- Multiavatar and boring-avatars are already covered in the existing survey. No 2024-2026 project was found that combines TypeScript, layered illustrated face parts and CC0; none was found because only two search results pages were read, not because none exists.

## Licence mechanics for an MIT npm package

- **CC0:** a waiver, no conditions [4]. Fine to bundle. Still record provenance per asset (source URL, artist, date).
- **MIT, Apache-2.0:** ship the licence text and notices (a `THIRD_PARTY_NOTICES` file in the package). Apache-2.0 also asks for stated changes if the files are modified.
- **CC BY (3.0 or 4.0):** the CC FAQ states all licences require attribution and that the method depends on the medium; credit cannot be dictated to the exact placement [26]. Mechanism in DiceBear: each definition carries `meta.license.text`, a ready sentence of the form "Remix of <Title> by <Artist>, licensed under CC BY 4.0 (link)" [5]. The in-house cut-out package turns that into an acknowledgement gate (a CC BY style cannot be used until the caller acknowledges the duty) and emits the credit text and a credits listing from the descriptor. Proposed for sigilsmith: every extra manifest carries `attribution: {text, url, licence}`; `createSigil` result and a `credits()` function expose it; the existing `check` command fails when a CC BY set is used and no credits surface is declared; the CC BY generators are not on the default path. CC BY 4.0 also requires indicating changes, which is live because recolouring and composing are changes.
- **CC BY-SA:** the CC FAQ says ShareAlike applies to adaptations that are shared publicly, but "CC licenses do not require the collection or the compilation itself" to be BY-SA; each item stays BY-SA while the collection can be licensed differently [26]. Consequence: shipping unmodified OpenMoji files in a package with MIT code can be defended as a collection; a composed or recoloured output SVG is an adaptation and carries BY-SA. That makes every generated image BY-SA and is hard to explain to consumers. Not recommended; whether embedding in code makes the whole package an adaptation is a legal question I did not resolve.
- **GPL:** the CC FAQ says CC licences are not compatible with major software licences, with BY-SA 4.0 one-way compatible with GPLv3 under special conditions, and CC0 GPL-compatible [26]. LPC layers under GPL or BY-SA, and the GPL-3.0 generator, cannot go into an MIT package; filtering to CC0 and OGA-BY layers is possible but the result is pixel art.
- **Artist's own terms** (Avataaars, Bottts, unDraw): text is not a standard licence, may forbid repackaging (unDraw does) [12]; treat as not bundleable until the exact text is read.

## Terminology

- **Avatar generator / avatar maker**, **layered SVG parts**, **paper-doll** (layered dress-up), **modular character**, **sprite layering** (game term, used by LPC), **head-and-shoulders bust / portrait** versus **full-body** versus **head only**.
- **Component, variant, colour palette** are the terms of DiceBear's definition format; Figma-community kits use "components with variants" [3].
- **Palette swap / indexed colour** for recolouring by role (in-house term, classic game technique).
- **Skin-tone modifiers** for emoji: five modifier code points after a base person (the SVG file names in Noto contain `1f3fb` to `1f3ff`); six folders in Fluent counting Default [13][15]. The Fitzpatrick-scale origin of the modifiers is general knowledge, not checked here.
- **Identicon** (hash geometry) versus **illustrated avatar**; **RGI emoji** (recommended for general interchange) is the Twemoji scope term [14].
- **Silhouette test** (distinctiveness by solid-fill outline), in-house implementation above.

## Comparison table

| Set | Licence (exact) | Format | Parts / slots | Skin tones | Combinatorial size | Style | Maintenance | Verdict |
|---|---|---|---|---|---|---|---|---|
| DiceBear `jonna` | CC0 1.0 | JSON, SVG paths | 13 slots | 8 | 6.4e11 raw (computed) | unverified visually | active (styles repo pushed 2026-12-02) | bundle (after contact-sheet check) |
| DiceBear `open-peeps` | CC0 1.0 | JSON | 5 slots (head 48, expression 30) | 5 | 3.7e5 | hand-drawn, friendly | active | bundle |
| DiceBear `lorelei` | CC0 1.0 | JSON | 11 slots | colour is an option | 2.9e8 | line art | active | bundle |
| DiceBear `notionists` | CC0 1.0 | JSON | 11 slots | none | 2.5e11 | monochrome line | active | bundle (non-diverse tones) |
| DiceBear `pixel-art` | CC0 1.0 | JSON | 8 slots | 8 | 1.2e9 | pixel | active | bundle as an alternative look |
| DiceBear `skyline` | CC0 1.0 | JSON | 4 slots | n/a | about 5.6e3 | silhouettes | active | bundle (groups) |
| DiceBear CC BY styles (micah, toon-head, big-ears, adventurer, personas, miniavs, big-smile) | CC BY 4.0 | JSON | 5 to 11 slots | 3 to 8 | 1.3e3 to 2.4e10 | varied, many friendly | active | optional peer + credits |
| DiceBear avataaars, bottts | artist's own terms | JSON | many | 7 | 2.0e8 | familiar | active | avoid |
| Open Peeps (artist kit) | CC0 | SVG, PNG, design files | n/a | 5 | "over 584,688" (artist's claim) | hand-drawn | unverified | study only |
| Humaaans | CC0 | SVG, design files | hair, tops, pants | not stated | not stated | flat full-body | unverified | study only |
| Fluent Emoji | MIT | SVG (Flat, Color, High Contrast), PNG 3D | 1,595 emoji | 6 on people | few hundred people | friendly flat/3D | pushed 2026-08-24, slow | bundle (subset) |
| Twemoji (jdecked) | code MIT, graphics CC BY 4.0 | SVG | 4,009 SVGs | 2,060 tone variants | few hundred people | flat | v17, pushed 2026-06-01 | optional peer + credit |
| Noto Emoji | Apache-2.0 (images), OFL-1.1 (fonts) | SVG, PNG | 3,751 SVGs | 2,045 tone variants | few hundred people | flat | pushed 2026-10-26 | optional peer / bundle with NOTICE |
| OpenMoji | CC BY-SA 4.0 (code LGPL-3.0) | SVG, PNG | 4,570 SVGs | 2,045 tone variants | few hundred | outline-flat | active (2026-12-02) | avoid |
| game-icons.net | CC BY 3.0 | SVG mono | about 4,180 icons | n/a | n/a | fantasy game | pushed 2026-04-23 | optional peer + per-author credits |
| Kenney packs | CC0 | mostly raster (unverified per pack) | e.g. 270 assets | unverified | n/a | cartoon | active (site) | study only |
| LPC generator | code GPL-3.0; art CC0 / CC BY-SA / CC BY / OGA-BY / GPL per layer | PNG sprites | many layers | multiple | large | pixel 64x64 | very active | avoid (study credits export) |
| OpenGameArt items | per item, many CC0 | mixed | n/a | n/a | n/a | mixed | n/a | study only (unverified) |
| Mayandev/notion-avatar | code MIT, assets CC0 (README) | SVG | claimed 200+ | n/a | n/a | monochrome | pushed 2026-10-30 | study only |
| Blobz | MIT | TS, SVG | n/a | n/a | n/a | abstract blobs | 79 commits | study only |
| unDraw | custom, forbids repackaging | SVG | n/a | n/a | n/a | flat | n/a | avoid |

## Open questions

- Does `jonna` render well at 64 to 256 px, and are its 8 skin tones applied to all body parts consistently? Needs a rendered contact sheet.
- Exact component placement semantics in the definition format (positions in `canvas`, `hides` rules, PRNG consumption), which a TS renderer must reproduce to match DiceBear output if byte-equality is wanted (probably not wanted: sigilsmith needs its own deterministic stream).
- The exact text of the Pablo Stanley terms for Avataaars and Bottts (the site's certificate had expired at fetch time).
- Kenney: per pack, formats and the licence file for the character and building packs; the isometric buildings pack page returned 404 and the OpenGameArt copies returned 403.
- Whether OpenGameArt CC0 SVG buildings exist at usable quality (not opened).
- Legal: whether a recoloured or composed output image from a CC BY-SA asset obliges the consumer, and how CC BY credit must surface in an app that shows hundreds of identity images (one credits page versus per image). Needs a lawyer, not research.
- "Clearly distinguishable": no source gives a perceptual measure for avatar sets; the silhouette IoU test and a perceptual-hash distance over a sample are proposals, not verified thresholds.
- Searches not run: Kenney city/character pack contents beyond page names, OpenGameArt notable character packs, Microsoft Fluent Emoji trademark or brand terms, Twemoji skin-tone semantics, licence of `cast-avatar`.

## REFERENCES

1. [DiceBear repository (11.x branch, MIT)](https://github.com/dicebear/dicebear)
2. [dicebear/styles: style definitions as JSON and LICENSE.md per style](https://github.com/dicebear/styles)
3. [dicebear/schema: JSON Schema for definitions and options (MIT)](https://github.com/dicebear/schema)
4. [DiceBear: avatar styles by licence](https://www.dicebear.com/licenses/)
5. Computed from the definition files of [2]: `src/<style>.json`, fetched 2026-12-05 (e.g. [open-peeps.json](https://github.com/dicebear/styles/blob/main/src/open-peeps.json), [jonna.json](https://github.com/dicebear/styles/blob/main/src/jonna.json), [skyline.json](https://github.com/dicebear/styles/blob/main/src/skyline.json))
6. [DiceBear: Open Peeps style page](https://www.dicebear.com/styles/open-peeps/)
7. [DiceBear repository page, version and style count](https://github.com/dicebear/dicebear) (same as 1; pushed date from the GitHub API, 2026-12-03)
8. [dicebear/styles LICENSE.md](https://github.com/dicebear/styles/blob/main/LICENSE.md)
9. [Open Peeps by Pablo Stanley](https://www.openpeeps.com/)
10. [Humaaans by Pablo Stanley](https://www.humaaans.com/)
11. [Mayandev/notion-avatar](https://github.com/Mayandev/notion-avatar)
12. [unDraw licence](https://undraw.co/license)
13. [microsoft/fluentui-emoji (MIT)](https://github.com/microsoft/fluentui-emoji)
14. [jdecked/twemoji](https://github.com/jdecked/twemoji)
15. [googlefonts/noto-emoji](https://github.com/googlefonts/noto-emoji)
16. [hfg-gmuend/openmoji](https://github.com/hfg-gmuend/openmoji)
17. [game-icons.net about and licence](https://game-icons.net/about.html)
18. [Kenney support: licence](https://kenney.nl/support)
19. [Kenney: Toon Characters 1](https://kenney.nl/assets/toon-characters-1)
20. [Kenney: 2D asset category](https://kenney.nl/assets/category:2D)
21. [Universal LPC Spritesheet Character Generator](https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator)
22. Search results (snippets, pages not opened): [isometric house pack](https://opengameart.org/content/isometric-house-pack), [building isometric art in vectors](https://opengameart.org/content/building-isometric-art-in-vectors), [isometric village builder](https://opengameart.org/content/isometric-village-builder), [isometric office 1](https://opengameart.org/content/isometric-office-1)
23. Search results (snippets): [citygen](https://github.com/t-mw/citygen), [gen-city](https://github.com/neki-dev/gen-city), [svg-artisan](https://www.npmjs.com/package/svg-artisan)
24. [lirena00/blobz](https://github.com/lirena00/blobz)
25. [cast-avatar on npm (README via unpkg)](https://app.unpkg.com/cast-avatar@1.9.0/files/README.md)
26. [Creative Commons FAQ](https://creativecommons.org/faq/)
