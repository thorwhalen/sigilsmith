# Procedural 2D characters, buildings and objects in the browser, and marking custom images

Research theme 4 for [thorwhalen/sigilsmith#27](https://github.com/thorwhalen/sigilsmith/issues/27). Date: 2026-12-05. Status: research input for a design note; nothing here is decided.

## Summary and recommendation

1. **The slot model is settled practice, and one open format already expresses it.** DiceBear's definition schema (v3.2, JSON) is a canvas plus named components, each with weighted variants (SVG element trees), a probability, rotate/scale/translate ranges, tags, a `hides` list for coherence, and colour groups with contrast and not-equal constraints [1][2]. Hand-built avatar sets (Open Peeps, Humaaans, Micah, Lorelei) are all this shape [5][9][10]. Recommendation: **adopt that schema as the part-data interchange format (a subset), render it with sigilsmith's own seeded RNG and palette code, and extend it only through a thin sidecar** (colour roles, size tiers, anchors for the buildings). Do not depend on `@dicebear/core`: its output must be byte-identical across its own ports [4] but that gives us no guarantee about our golden files, and its per-style licences vary (50 CC0, 14 CC BY, 1 MIT, 4 artist's terms, counts as of the licences page today) [6].
2. **Hybrid, not purely parametric.** Hand-drawn parts with parametric colour, scale and placement is what every system measured here does. Purely parametric faces (computed shapes) are tiny but look generic; a hand-drawn catalogue is where "game quality" comes from. The measured kits are small: Micah's whole definition is 8.6 kB gzip for about 1.8e5 combinations, Open Peeps' is 97 kB gzip [7].
3. **About 1,000 clearly different people needs few options per slot** if the slots are salient: roughly 6 to 10 hair styles x 8 hair colours x 8 to 10 skin tones x 4 to 6 other salient slots gives more than 10^4 combinations (estimate; the real limit is perceptual distinctness at 24 to 48 px, which belongs to another theme).
4. **Colour by roles resolved to literal hex at render time**, not CSS variables: sigilsmith SVGs are stored, embedded as `<img>` and used as targets, where outer CSS does not reach and `<use>` clones do not inherit styling unless asked to [19]. Skin from the 10-tone Monk scale (CC BY 4.0, attribution required) [14], with a two-tone cel shade derived by an OKLCH lightness shift from the existing palette code.
5. **Buildings are a facade split grammar in miniature** (floors x bays, a few roof, door, window and sign variants), in one fixed 3/4 front elevation, with height mapped from group size through discrete tiers so a given item does not change when other items change [16][18]. Signs carry initials or a short code at small sizes and the full name only above a size tier.
6. **Objects reuse an icon set** (Lucide is ISC, 1600+ icons per its README) mapped by keyword, then framed (pedestal, card or badge) in the same outline, palette and shading as the avatars [22].
7. **Style consistency is enforced by shared constants** (one outline width in viewBox units, one palette function, one light direction, one projection), plus **detail tiers by render size** passed as an explicit parameter, so output stays a pure function of seed and params.
8. **Custom mark: baked into the delivered image, not only drawn by the component.** The React `<Sigil>` is not the only consumer: `useSigil` returns a bare `src` that any app can put in its own `<img>`. So the mark must be in the derivative the API hands out (an SVG wrapper embedding the raster plus a corner mark), the API must have no switch to suppress it, and the original must never be returned by the display path. Honest threat model: a user or app that holds the original file can always show it unmarked; "cannot be removed" means "no supported path removes it and the default path always draws it". C2PA and invisible watermarks add little here (section 10).
9. **AI-made part libraries are viable offline and frozen**, with a licence check per model (FLUX.1 schnell is Apache-2.0 [25]) and a copyright caveat: outputs with insufficient human control may not be protected [26], so a human-curated, hand-cleaned library is both better quality and safer. Per-item generation is a different feature (sigilsmith's remote generator seam) and is not recommended for identity images.
10. **Fit with the frozen-version rule:** a part library plus renderer is one generator major (`people@1`); the library's content hash is part of the manifest; adding or reordering parts is `people@2`. Details in the last section.

## What already exists (in-house)

- **Generator and extra structure.** A generator is `meta.ts` (plain data: id, major, kind, defaults, default inputs), `v1.ts` (`{ ...meta, render }`) and `manifest.ts` (zod params, lazy import), one line in `src/node/builtins.ts`, one entry in `tsup.config.ts` (AGENTS.md, `docs/design/proposal.md` section 2.4). Extras live in `src/extras/<id>/`, are tagged `tier: 'extra'`, and are shipped only when a config selects them; the first, `screenshot@1`, embeds the image inside an SVG so output is byte-stable and usable for targets and stored records (proposal section 12, item 44). That embedding technique is exactly what the custom mark needs.
- **`badge@1`** (`src/generators/badge/`) already draws an icon of the item's kind on a key-coloured tile with a clipped caption (`captionOf`, `maxCaption`), using 24-unit line icons. It is the seed of the "objects as icons" category and of the sign-label clipping.
- **Kernel pieces to reuse**: `renderContext` (seed to hash, seeded sfc32 RNG salted by `id@major`, OKLCH palette), `src/palette.ts`, `src/svg.ts` (escaping, tiles), the feature-set mapping (`src/features.ts`) that maps item attributes to generator params (this is the "meaningful mapping" half of issue 27), and `glyph@1`'s per-channel golden matrix, the precedent for freezing a many-parameter generator.
- **Custom images**: records have `source: 'custom'`; resolution puts custom first; `storeCustom` checks magic bytes and size and refuses SVG unless `allowSvg`; `pictureRecord(url)` and `<Sigil fallback>` show the item's own picture with the sigil as fallback (proposal sections 2.7, 2.8, 12 items 18, 20, 52). The mark attaches at these points.
- **The external-module seam** is [#12](https://github.com/thorwhalen/sigilsmith/issues/12) (released in 0.5.0: generator modules outside the package named in the config). Extras for this theme ship through it as separate npm packages.
- **The in-house cut-out rig package (cutan)** has a character descriptor, an anchor/socket vocabulary (where an attachment's anchor is drawn at rest) and carving of parts from images (README and CLAUDE.md layout read only). It is a Python and video-rendering system, so it is useful as a vocabulary (parts, anchors, swap sets, views) and not as code to port; I did not read its descriptor schema in detail.
- **Prior survey**: `docs/research/generator-survey.md` covers DiceBear (MIT code; per-style licences), Multiavatar (custom licence, not bundleable) and the icon sets. Not repeated here beyond what the architecture needs.

## 1. How layered, slot-based avatar systems are built

### DiceBear (the most explicit, data-driven one)

- **Definition**: JSON with `meta` (licence, creator, source), required `canvas` (`width`, `height`, `elements` root tree), `components`, `colors`, global `attributes` [1]. Limits are in the schema: up to 512 components, 512 variants per component, 1024 elements per tree [1].
- **Element types**: `element` (whitelisted SVG tags; `script`, `foreignObject`, `a` blocked), `text` (only `initial` and `initials` variables), `component` (a reference by `name`, emitted as a `<use>` with its own attributes), `defs` (hoisted into one document-wide `<defs>`) [1]. An injection filter rejects external `url(...)`, `expression(...)`, `javascript:` and backslash escapes [1]. This is a ready-made safe subset for a public library that renders third-party part data.
- **Component**: `width`, `height`, `probability` (0 to 100, default 100), `rotate`, `scale`, `translate` ranges (`min`, `max`, optional `step`; translate as a percentage of the component's own size), `variants`, and `extends` for aliases [1]. Each component is independent: the PRNG picks a variant per component separately [2].
- **Variant**: `elements`, `weight` (default 1; 0 only drawn when all are 0), `tags` (`category` or `category:value`) and `hides` (names of components that render nothing while this variant is picked) [1]. `hides` is the coherence mechanism: a hat variant hides the hair component.
- **Colours**: groups of 1 to 128 hex values, with `contrastTo` (pick the highest WCAG 2.1 contrast against another group), `notEqualTo` and `minContrast`; attributes reference a group as `{ "type": "color", "name": "skin" }` [1]. Cycle detection is at render time, not in the schema [1].
- **Core rendering** (`createAvatar`): merge options with the style's defaults, `createPrng(seed)`, `style.create({ prng, options })`, then background, scale, flip, rotate, translate, viewbox mask, optional random ids, and licence metadata embedded in the SVG [3]. The main README states that all language ports must produce byte-identical SVG [4]. It does not name the PRNG (not verified; the source files were not read past `core.ts`).
- **Authoring**: most official definitions are exported from a Figma plugin [5]. Where a style is the artist's remix, the licence is named in the definition's `meta` [5].
- **Measured parts per slot** (my analysis of the official definition files [5][7]):

| Style | Canvas | Components | Variants per component (as defined) | Product of variants |
|---|---|---|---|---|
| Micah | 360 | 11 | clothes 3, ears 2, eyebrows 4, eyes 5, hair 8, mouth 8, nose 3, glasses 2, facial hair 2, earrings 2, head 1 | 1.8e5 |
| Lorelei | 980 | 11 | hair 48, eyes 24, mouth 27, eyebrows 13, nose 6, glasses 5, head 4, beard 2, earrings 3 | 2.9e8 |
| Open Peeps | 704 | 5 | head 48, expression 30, facial hair 16, accessories 8, mask 2 | 3.7e5 |
| Adventurer | 762 | 8 | hair 45, mouth 30, eyes 26, eyebrows 15, earrings 6, glasses 5, details 4 | 6.3e7 |

The product ignores probability (absent options), colour choices and the transforms, so it is a lower bound on distinct files and an upper bound on distinguishable ones.

### Avataaars

A React component whose option props are the slot list: `topType`, `accessoriesType`, `hairColor`, `facialHairType`, `clotheType`, `clotheColor`, `eyeType`, `eyebrowType`, `mouthType`, `skinColor`, plus a `Piece` component that renders one part (`pieceType`) [8]. MIT code [8]. DiceBear lists the avataaars styles under "artist's own terms" [6]. Useful as a naming vocabulary; the internal component tree could not be confirmed from the README.

### Open Peeps and Humaaans

Both are CC0 kits by the same illustrator, distributed as Figma/Sketch building blocks: Open Peeps parts are hair, eyewear, facial expression, body, facial hair and colour, with ready-made busts, standing and sitting figures; the site claims over 584,688 combinations (its own figure, not verified) [9]. Humaaans mixes hairdos, tops and pants and lets body parts be rotated and positioned freely [10]. DiceBear's Open Peeps style is a CC0 remix with five components [5][6][7].

### Multiavatar

Six parts (Environment, Clothes, Head, Mouth, Eyes, Top), 16 base characters x 3 versions, stored as grayscale SVG with colours applied by script in three themes (A, B, C); an id string becomes six numbers 00 to 47, one per part [11]. Two ideas worth copying: grayscale shapes with colour applied by code, and "hidden" part versions (colour `none`) to get different silhouettes from one drawing. Its licence is custom and forbids re-packaging, so it is not bundleable (in-house survey).

### LPC character generator (sprite layers)

Items are image layers from `spritesheets/` described by `sheet_definitions/`; z-position data is kept in a CSV and generated metadata modules (index, palette, item, credits, layers) feed a catalogue reader; palette recolouring runs in WebGL fragment shaders with a palette texture (1 to 32 colours per variant), with a CPU fallback; artwork licences are mixed (CC0, CC-BY-SA, CC-BY, OGA-BY, GPL) and the tool exports a credits sheet because credit is required except for CC0 [12]. Copy: explicit z-order data separate from art, and a per-asset credits table. Do not copy: raster layers, and its licence mix (share-alike is incompatible with an MIT bundle).

### Mii-style creators (placement sliders)

The Wii Mii record is a good model of the placement catalogue: per part a type index, a colour index, and for eyes, eyebrows, nose, mouth and glasses a size and a vertical position (and rotation and horizontal spacing for eyes and eyebrows), all as small integers: for example eye type 0 to 47, eye vertical position 0 to 18 (default 12), size 0 to 7 (default 4), spacing 0 to 12; face shape 0 to 7; skin colour 0 to 5 [13]. The format is documented by reverse engineering and the characters are Nintendo's, so this is a design reference only. The lesson is that **placement is a few integer steps around a default, per part**, which keeps faces valid (no eyes on the chin) and is what DiceBear's `translate` ranges with `step` express.

### What to copy

A slot list with a fixed z-order; variants with weights, tags and `hides`; per-slot transform ranges with steps; named colour groups with constraints; licence metadata inside the document; part data as JSON separate from the renderer; credits generated from the part data. What not to copy: pixel layers, shader recolouring, mixed share-alike licences.

## 2. Parametric geometry versus hand-drawn part libraries

| | Parametric geometry | Hand-drawn parts + parametric colour/scale/placement |
|---|---|---|
| Bytes | Smallest (code only) | A library: 8.6 to 103 kB gzip per measured kit [7] |
| Quality | Generic, "geometric" look | As good as the artist |
| Combinatorial reach | Continuous, unbounded; hard to keep every sample valid | Product of slot sizes; every sample is valid because each part is designed |
| Style consistency | Automatic (shared primitives) | Needs one artist or a style guide; mixed sources clash |
| Maintenance | Code changes break goldens | Data changes are additive within a major |

Hybrid works best: **hand-drawn silhouettes, parametric everything else** (colour roles, stroke, scale and offset ranges, expression via a parameter that selects among drawn mouths and brows). Parametric shape is worth keeping for the things that are naturally numeric: building floors and bays, tower height, sign width, face width and eye spacing.

How many parts per slot for about 1,000 distinct people (estimate, not measured): with `k` independent slots of `n` options the count is `n^k`, so 1,000 needs `n` about 3.2 at six slots or 10 at three. Real kits use a few large slots (hair 45 to 48) and many small ones (2 to 8) [7]. Distinctness for a viewer is carried by the **salient** slots (skin, hair colour, hair style, one accessory slot), so budget: about 10 skin tones, 8 hair colours, 8 to 12 hair styles, 4 head or face shapes, 3 to 4 accessory states (none, glasses, hat, scarf), plus a few low-salience slots (brows, mouth) for variety: salient product alone is 10 x 8 x 10 x 4 x 4 = 12,800. This is the budget implied by the numbers above; whether 1,000 are actually told apart at 32 px is for the perception theme.

## 3. Colour systems for characters

- **Skin.** The Fitzpatrick scale (six types, 1975, dermatological, based on self-reported sun response) underlies the Unicode emoji skin-tone modifiers U+1F3FB to U+1F3FF, with types I and II merged, and is criticised as eurocentric and a poor measure of skin colour variation [15]. The Monk Skin Tone Scale has ten tones, was released in 2023, and its ten colours are licensed CC BY 4.0, so using it needs credit [14]. Hex values as listed on Wikipedia: `#f6ede4 #f3e7db #f7ead0 #eadaba #d7bd96 #a07e56 #825c43 #604134 #3a312a #292420` [14]. I could not read the values on the scale's own site (the page fetched returned only its title), so check them against the original before freezing a golden. Existing kits use fewer: Open Peeps' DiceBear remix has 5 skin values, Adventurer 4, Micah 3 [7]. Recommendation: use the ten Monk tones as the library's skin group, sampled uniformly (a diversity choice), and keep the colours as a frozen table in the library data.
- **Hair.** Hair groups in the measured kits have 10 to 14 values (Micah 13, Adventurer 14, Open Peeps `headContrast` 10) [7]. Use 10 to 12 hand-chosen values including non-natural colours as "play" colours, in the same table format.
- **Cel shading with two tones.** Do not store a second colour per part: derive `shade = shift(base)` in OKLCH (lower lightness, slight chroma increase, small hue shift toward blue-purple, constants fixed per library). The existing `palette.ts` already works in OKLCH. The choice of constants is an artistic decision I have not sourced; label it a recommendation.
- **Contrast constraints.** DiceBear's `notEqualTo` (a hair colour must differ from the background) and `contrastTo` (picks the highest WCAG contrast) [1] are what keep a hat from vanishing into a background. Copy both.
- **Recolouring mechanisms.** (a) Literal substitution at render time (a role token in the part source, replaced by hex when the SVG string is built) works in `<img>`, stored files and targets. (b) CSS custom properties work only for inline DOM, and the `<use>` shadow tree does not inherit styles unless the referenced element asks for it (`fill: inherit`) [19]. (c) `currentColor` is the same inheritance story. Recommendation: (a).

## 4. Procedural buildings in 2D

- **Shape grammars.** Introduced by Stiny and Gips in the early 1970s for painting and sculpture, later used heavily in architecture [17]. Müller, Wonka, Haegler, Ulmer and Van Gool, "Procedural modeling of buildings", ACM Transactions on Graphics 25(3), SIGGRAPH 2006, pp. 614 to 623, introduced CGA shape, a shape grammar for building shells, building on the split grammars of Wonka et al. (2003) [16]. I did not read the split-rule section itself; what is used below (recursive subdivision of a façade into floors and tiles) is the standard reading of that line of work and is labelled as an adaptation.
- **A 2D adaptation for a 64 to 256 px image**: a split grammar over a rectangle. Rule 1: split vertically into floors (ground floor with a door, upper floors, roof). Rule 2: split each floor horizontally into `bays`. Rule 3: fill each cell from a small tile set (window types, door types, blank). Rule 4: roof kind (flat, gable, hip, dome, spire). All choices drawn from the seeded RNG with weights. The grammar fits in a few dozen lines; the artwork is the tile set (about 4 windows, 3 doors, 4 roofs, 3 materials, 2 to 3 extras such as flag, antenna, chimney, awning) giving 4 x 3 x 4 x 3 x 3 = 432 per floor/width configuration before colour (estimate); wall colour (8 to 10), roof colour (8) and width x height tiers (about 4 x 5) multiply that well beyond 1,000.
- **Projection.** Pick one fixed view for all three categories. The 2:1 dimetric ("isometric") view is the game convention because 26.565 degrees falls on square pixels and needs no perspective maths; oblique top-down views avoid extra z-ordering [18]. For small images the **front elevation with a slight roof overhang and a ground line** is cheaper and reads better at 32 px (judgement, not sourced), and it matches a head-and-shoulders avatar's frontal view. Isometric buildings cost more paths per building (three visible faces) and need face shading rules; recommend front elevation at v1 and treat isometric as a possible `style: 'iso'` major later.
- **Size to height.** Number of floors from group size by a monotone, saturating map (for example `floors = clamp(1 + round(log2(n)), 1, F)`; the log form is an estimate, not sourced), then discrete **size classes** (hut or shop, house, block, tower) rather than a continuous value, with named thresholds in params. The mapping must use the group's size as an input (a "feature" in sigilsmith terms) and **never the rank among the other groups**, or one team joining would change every other team's image.
- **Signs.** At small sizes a name does not fit. Options: (a) initials or a code of 1 to 4 characters in `<text>`, with `textLength` and `lengthAdjust="spacingAndGlyphs"` so the text keeps its width even if the font is not loaded [20]; (b) path outlines of the text via a font parser (opentype.js is MIT, `getPath`, `getAdvanceWidth`, `Path.toSVG`, but is about 120 kB per its README [21], far too heavy for the browser kernel; acceptable only as a build-time step in an extra); (c) a tiny built-in stroke alphabet drawn from paths (deterministic everywhere, tens of glyphs, about 1 to 2 kB of data; my estimate). The in-house `captionOf` already does the clipping (ellipsis). Recommendation: (a) in v1 with the full name put in `<title>` and a `maxChars` param, (c) only if font-independent output is wanted; show the full name on the sign only in the highest detail tier. Rendering still depends on the viewer's font, but the SVG string, and so the golden, does not.
- **Distinctness for buildings** comes from silhouette first (height class, roof kind, width), then colour, then window pattern; at 32 px window detail disappears (see LOD), so silhouette and colour must carry the identity, and the encoding step should put the most important attribute on them.

## 5. Objects and tools

- **Keyword to icon**: the survey already lists Lucide (ISC, 1600+ icons by its README), Iconify, Phosphor and Tabler [22]. I could not confirm from Lucide's README that per-icon tags exist (the repo has an `icon.schema.json`, content not read). The mapping table `{ tool kind or keyword -> icon name }` is data owned by the app's config; the extra needs only a lookup and a fallback (`badge@1`'s `none` and `doc` pattern).
- **Framing as an "object"**: put the icon on a pedestal, card or badge drawn in the avatar style (same outline width, palette, two-tone shade), so a tool reads as the same family as a person and a building. `badge@1` is the 24-unit line-icon version; the illustrated version draws the icon filled with a shade and a cast shadow in the same light direction.
- **Alternatives for richer objects**: CC0 sets (Kenney, no attribution required [30]) and MIT sets (Fluent emoji, MIT [32]) exist; Twemoji's graphics are CC-BY 4.0 [31]. Any of them has its own style, which breaks consistency unless re-drawn, so treat them as sources to restyle, not to mix.

## 6. Style consistency across the three categories

Shared style constants (one module, frozen with the library): outline width (as a fraction of the viewBox, for example 2.5 percent, a placeholder), outline colour (a darkened shade of the fill, or a fixed ink), corner radius, light direction (top-left), shadow offset, shade constants, palette function, canvas size (one square viewBox for all), ground line and margin. Views: busts and building fronts are both frontal; objects are frontal. Style drift is controlled by having a single artist or a single style spec; the in-house cut-out package has a style-spec and lint idea that could inspire a checker (a `check` that measures stroke width and palette membership), which I have not examined in detail.

## 7. Level of detail by render size

- **Principle**: typography solved this with the optical size axis: glyphs designed for small sizes get thicker strokes and looser spacing [29]. The same applies to avatars: below a threshold, drop detail and thicken strokes.
- **Tiers (estimates, to be validated with the perception theme)**: tier 1, 16 to 24 px: silhouette, hair, skin, one accessory, no mouth detail, no window panes, no sign text; tier 2, 25 to 64 px: add eyes, brows, mouth, windows, sign initials; tier 3, above 64 px: full detail, sign name, secondary accessories. A part has up to three drawings or a `minTier` per element (a `lod` attribute on elements in the sidecar).
- **Determinism**: `ctx.size` exists in `RenderContext`, but a `size`-dependent output makes the image depend on a pixel argument and breaks "same key, same image" caching unless size enters the cache key (the React hook's cache key already includes `size`). Recommendation: a param `detail: 'auto' | 1 | 2 | 3`, with the host resolving `auto` to a tier from the requested size before rendering, and the tier recorded in the plan, so stored records and goldens name their tier and never depend on a continuous number.
- **Culling rule**: element drawn only if its smallest feature is at least about 1 device pixel at the tier's nominal size (estimate), computed offline when the library is built and stored as `minTier`, not at render time.

## 8. Output size

Measured today (my script against the DiceBear HTTP API 9.x, five seeds per style, `gzip -9`; these are the official remixes and include their licence metadata) [7]:

| Style | Mean raw bytes per avatar | Mean gzip bytes |
|---|---|---|
| identicon | 1,154 | 580 |
| thumbs | 1,641 | 786 |
| pixel-art | 1,783 | 833 |
| fun-emoji | 2,571 | 1,146 |
| personas | 3,650 | 1,446 |
| bottts | 4,540 | 1,515 |
| micah | 4,795 | 2,075 |
| big-smile | 5,029 | 2,353 |
| avataaars | 5,991 | 2,416 |
| lorelei | 6,623 | 3,150 |
| adventurer | 8,777 | 3,939 |
| open-peeps | 11,668 | 5,387 |
| notionists | 15,121 | 6,849 |

Observations: the illustrative styles are 3 to 15 kB raw per avatar; the output carries 700 to 800 bytes of licence metadata (RDF), which is a form of in-document attribution; none of the sampled files used `<use>` (the avatar paths are inlined), so symbol reuse does not help a single avatar and only helps when many avatars share one document. Techniques: reduce coordinate precision (one decimal in a 100-unit viewBox is enough at 64 px; estimate), absolute-to-relative commands and shorthand, merge same-fill paths, and run SVGO (MIT) on the library at build time [23] (its README gives no savings figures; I did not run it). Library bytes ship once per category and lazily (see the kernel rule in AGENTS.md). Target proposed: **2 to 4 kB raw, 1 to 2 kB gzip per avatar at default tier** (estimate, compatible with Micah-class detail), and one library chunk of under 30 kB gzip per category. Note that kit sizes above are for pretty-printed definition JSON: Micah 92 kB raw, 8.6 kB gzip; Lorelei 182 kB, 39 kB; Open Peeps 307 kB, 97 kB; Adventurer 384 kB, 103 kB [7].

## 9. Licences of candidate part sets

- **DiceBear style files**: MIT for shims and build scripts; each style has its own licence: 50 CC0, 14 CC BY 4.0, 1 MIT, 4 "artist's own terms" [5][6]. CC0 includes Open Peeps, Lorelei and Notionists remixes [6]; CC BY includes Micah, Big Smile and Adventurer [6]. CC0 definitions can be redistributed in an MIT package without attribution. Check each style's `meta.license` in its own file before use, as the page itself says the licence texts are authoritative [6].
- **Open Peeps and Humaaans**: CC0 [9][10].
- **Kenney**: CC0, attribution not required [30].
- **Multiavatar**: custom licence, not bundleable (in-house survey). **Avataaars** code MIT [8], art terms per the DiceBear list [6].
- **LPC**: mixed, including share-alike; avoid [12].
- **Skin scale**: Monk tones CC BY 4.0, credit needed [14].

## 10. Marking custom images

### What "cannot be removed" can mean here

Threat model: the user (or the host app developer) supplies an image and wants it to look like a normal generated avatar. They can screenshot, re-encode, crop or fork the package. A pixel watermark can be removed by regeneration attacks, which perturb an image with noise and reconstruct it with a denoiser or generative model [28]. So the claim to make, and test, is narrower: **any image the component or the API hands out for a custom record carries the mark, there is no parameter, setting, config key or CSS-free path that suppresses it, and `check` flags code that bypasses it.** Whoever holds the original upload and copies it somewhere else is outside the scope; this is the same position as in the existing "bypass" scan in `check` (proposal section 12, item 21).

### Mechanisms

| Mechanism | Strength | Realistic in a browser component | Verdict |
|---|---|---|---|
| Overlay drawn by `<Sigil>` (DOM element on top of the `<img>`) | Removable by any consumer who uses the hook's `src` instead of the component, or by CSS | Yes | Not enough alone: `useSigil` returns a bare `src` |
| **Mark baked into the delivered derivative** (an SVG that embeds the raster and draws the mark; for raster targets, composited on the canvas) | Every consumer gets it; no flag to turn it off; survives copy and paste of the image | Yes (the `screenshot@1` extra already embeds images inside SVG) | **Recommended** |
| Mark in the stored original (re-encoded upload) | Strongest against casual removal | Destroys the user's file; breaks "custom images are never touched" | No: the original stays intact; the mark is added at delivery |
| C2PA content credentials | Cryptographically signed claims; hard binding by hashes; soft binding by fingerprint or invisible watermark; SVG listed among embeddable formats [27] | Signing needs a key, and metadata can be stripped (the spec itself says an asset can become separated from its manifest by removal or corruption of metadata) [27] | Not a mark; optional later as provenance for exports. Browser tooling not verified here |
| Invisible watermark | Survives some re-encoding | Removable by regeneration attacks [28]; needs an image domain implementation | No |
| Server-side only | n/a | Out of scope: this package is browser-first | No |

### Design of the visible mark

- A small badge in a fixed corner at a fixed fraction of the box (for example 28 percent of the side, minimum 8 px at the smallest tier; numbers are placeholders to test), two-colour (a light ring and a dark glyph) so it reads on any picture, with a "custom" glyph (for example a small pencil or frame) plus `aria-label` and `<title>` "custom image".
- Drawn **after** the image and outside any `object-fit` crop (the wrapper SVG has the fixed viewBox, the image is clipped inside it, the mark is a sibling).
- A single frozen helper (`src/mark.ts`, same status as `svg.ts`), versioned: `markVersion` is part of the record, a change is a new mark version.
- The kernel's `shownRecord` and `pictureRecord` path decide `custom`; the mark is added where the display `src` is produced (`useSigil` and `deliver`), so the hook cannot return an unmarked custom `src`. The API exposes no `mark: false`; the only way to display the original is to not use sigilsmith for that image, which `check` can warn on.
- Accessibility: the "custom" state is also exposed as text (title and `data-custom`), not only as a visual.

## 11. Optional AI path

- **Offline library production, then frozen.** Generate candidate parts with an image model, vectorise (VTracer is MIT, raster to SVG, runs in Rust, Python and WASM, with colour-cluster and watershed modes [24]), clean by hand, normalise to the style constants, then freeze into the library JSON with a content hash. The model's licence matters: FLUX.1 schnell is Apache-2.0 (personal, scientific and commercial use) with out-of-scope-use limits; the page does not say who owns the outputs [25]. The US Copyright Office's January 2025 report (part 2) concludes prompts alone do not give enough control to make a user the author of the output, while human selection, arrangement and modification can be protected [26]. Consequence: a frozen library that is mostly machine output may have **no copyright to license at all** (so a CC0 or MIT label on it is weak both ways), while a hand-cleaned one carries the cleaner's authorship. Record the model, version and prompts in the library's `meta`, as DiceBear's definitions record creator and source [1].
- **Per-item generation** (the hosted-image and in-browser-model entries of the survey) breaks determinism, size budget and the frozen-version rule, and gives an inconsistent style: not recommended for the identity sets. It remains available as a remote generator through the existing seam.
- Vector output from raster models gives heavy paths (many nodes); budget the cleanup (SVGO plus path simplification) as part of the library build, not the runtime.

## Recommended architecture for sigilsmith

### Packages and seam

- Three or four extras as separate npm packages loaded through the external-module seam [#12](https://github.com/thorwhalen/sigilsmith/issues/12): a shared **kit core** (renderer of the part-data format, colour roles, LOD, mark helper if not in the kernel) and per-category generators `people@1`, `buildings@1`, `objects@1`, each with `meta.ts`, `v1.ts`, `manifest.ts` as for `badge@1`. The kernel is untouched; the mark helper is the one exception because it must be in the display path (see below), and is small.
- The renderer is a seam on the generator: `render(ctx)` calls `renderKit(kit, spec, ctx)` where `kit` is frozen data. Another kit (a different art style) is a different package with the same renderer, not a fork.

### Slot model

- A kit has a canvas, an ordered list of **slots** (z-order = list order, back to front), each with `probability`, transform ranges (`translate`, `scale`, `rotate`, with `step`), weighted **parts**, and `hides` and `tags` per part, following DiceBear's definition [1]. Anchors are not in DiceBear: add a sidecar `anchors` map per part (named points: `eyeLine`, `neck`, `hatTop`, `doorBase`, `signCentre`) so accessories and signs can be placed relative to a part instead of the canvas; this is the vocabulary that the cut-out package uses too.
- **Explicit overrides**: `spec` params choose a part for a slot by id (a mapped attribute: `hair: 'curly-03'`, `scarf: 'stripe'`), the seeded RNG fills the unspecified slots. This is what the feature-set mapping already does for params, so the "meaningful mapping" requirement of issue 27 needs no new mechanism, only a slot list as the param schema.
- Multi-membership (groups) is the encoding step's concern: a primary group maps to the scarf colour or the building colour and secondary groups to up to N accessory marks.

### Part data format

- JSON conforming to a **subset of the DiceBear definition schema** [1] (elements: `g`, `path`, `circle`, `rect`, `ellipse`, `line`, `polygon`, `text`, `defs`, `use`; no animations; no `style`; the injection filter kept), with sidecar fields prefixed `x-` for sigilsmith (`x-anchors`, `x-minTier`, `x-roles`). Parts use role tokens (`{ "type": "color", "name": "skin" }`) exactly as DiceBear does [1], plus `shade` forms (`skin.shade`) for the cel shade.
- Part sources: CC0 kits (Open Peeps remix, Lorelei and Notionists remixes [6]) can be a first people kit with no authoring; but they differ in style from each other, so start with **one** kit and author buildings and objects to match it (or author all three in one style from scratch, in a Figma plugin flow like the official styles [5]).
- Build step offline: validate against the schema, SVGO, precision reduction, compute `minTier`, content hash, credits table from `meta`. The runtime ships only minified JSON (lazy chunk per kit).

### Colour model

Roles: `skin`, `hair`, `eye`, `ink` (outline), `cloth`, `accent`, `scarf`, `wall`, `roof`, `door`, `glass`, `sign`, `object`. Each role has a **group** (hex list, with `notEqualTo` and `contrastTo` constraints). `shade(role)` is an OKLCH shift with kit constants. Skin group = ten Monk tones [14]. Literal hex substitution at render. Theme safety: the existing palette's theme-safe approach for backgrounds.

### Building and object generators

- `buildings@1`: slots `base` (width tier), `floors` (from size class), `roof`, `door`, `window` (tile per bay), `sign`, `extras`. Grammar of section 4, front elevation, fixed canvas with a ground line, size classes from a `size` field. Name sign through `label` input, clipped by `captionOf`-style logic.
- `objects@1`: `{ icon, frame }` with a keyword-to-icon table in config, framing shapes (pedestal, card, badge) in the kit style; falls back to `badge@1`.
- `people@1`: bust (head, shoulders, optional scarf); full body is a different canvas and a later major or a second kit.

### LOD by size

Param `detail` (`auto`, 1, 2, 3), resolved by the host from the requested size to a tier, recorded in the plan; parts and elements carry `minTier`; strokes thicken one step in tier 1 (optical-size idea [29]). No generator reads a continuous pixel size.

### Custom-mark mechanism

As section 10: a frozen `markCustom(svgOrRaster, markVersion)` helper used wherever a display `src` or a delivered derivative is made for a `source: 'custom'` record; the wrapper SVG embeds the raster (the technique of `screenshot@1`) and draws the mark last; no option, config key or settings dial to disable it (the settings schema and `userSettings` do not list one); `check` flags display code that bypasses it; the stored original is never modified; a record field `marked: <markVersion>` documents what was applied.

### Fit with frozen versions and golden files

- A generator major = renderer algorithm + kit content hash + style constants. All of it is frozen once released (AGENTS.md "never change a released generator's output"). Adding parts, re-ordering parts, or changing weights changes which part a seed picks, so it is `people@2` with a new manifest entry and export subpath, never an edit.
- To make growth cheap later, pick by **stable part ids** and weighted selection over the id-sorted list so the kit can say `since: 1` per part; a `v2` can keep v1's parts and add new ones. Whether a different selection rule (highest-random-weight hashing, which only reassigns the seeds the new part wins) is worth adopting for v2 is an open question.
- Goldens: per generator (a seed matrix with every slot at least once, every tier, every skin tone; the `glyph@1` matrix is the precedent), and end to end through `createSigil` in the kernel golden. The mark has its own golden (`mark-v1.json`: the wrapper SVG for a fixed tiny raster at each tier).
- The shared helpers touched (`svg.ts`, `palette.ts`, the seed and key logic) stay frozen; new colour or shade helpers go in the kit package, not the kernel.
- Budget: kernel limit of about 4.2 kB gzip stays; each kit chunk is measured by `npm run measure`; the `check` budget counts the kit through `implies`.

## Terminology

Procedural avatar generation; parametric character design; modular asset kit; part, slot, anchor or socket, rig; layer and z-order; variant, weight and probability (DiceBear); tag and `hides` (coherence rules); colour role and palette group; two-tone cel shading; shape grammar, split grammar, CGA shape [16][17]; façade, bay, tile; oblique, dimetric, isometric projection [18]; level of detail (LOD) and optical size [29]; visual encoding (Bertin's visual variables, named in issue 27); provenance, hard and soft binding, content credentials [27]; regeneration attack on watermarks [28].

## Things not asked that matter

- **Attribution and credits** need a place: DiceBear embeds licence metadata inside each SVG (about 700 to 800 raw bytes, measured) [7]; for CC BY inputs (Monk tones) the package needs a credits table and an optional footer line.
- **Diversity of the generated population** is a product claim: uniform sampling over skin tones is a choice; document it, and show it in the `preview`.
- **Faces at small size, and distinctness measures**, are other themes; this report only budgets slots for them.
- **Uploaded SVG custom images** are refused by default (`allowSvg`); a marked wrapper embeds rasters only, to avoid a script or external reference path.
- **Text in SVG depends on the viewer's font**: goldens compare strings, not pixels.
- **Marking has a cost for apps that want their own pictures shown plainly** (the item's own picture with the sigil as fallback, `pictureRecord`): decide whether the mark applies to those or only to user uploads. It is a product question, flagged below.
- **The `<use>` shadow tree** does not inherit outer CSS [19]; avoid relying on CSS variables in stored SVG.

## Open questions

1. Is `pictureRecord` (an app's own picture) a "custom image" for the mark, or only `storeCustom` uploads? The issue says "users may supply their own".
2. Adopt the DiceBear definition schema as the format (reuse of tools and CC0 kits) or define a smaller own schema? The subset and the sidecar need a one-day spike on the validator and renderer (estimate: a few hundred lines).
3. One artist style for all three categories: author in-house, remix CC0 kits, or commission? The pairing of an Open Peeps-like bust with buildings and objects needs a style check.
4. Stable growth: weighted-by-id selection versus highest-random-weight hashing for `v2`.
5. The ten Monk hex values were read from a secondary source; confirm against the scale's own site.
6. Sign text: `<text>` with `textLength` (font-dependent pixels) versus a built-in stroke alphabet (font-independent, a few kB).
7. LOD thresholds and minimum feature sizes (all estimates here) must be set with the perception theme's findings.
8. C2PA for exported marked images: whether a browser library exists and is MIT was not checked.
9. Not verified: DiceBear's PRNG algorithm; Avataaars' internal component tree; LPC's z-order file format; per-icon tags in Lucide; Open Peeps' per-part counts in the original kit (the 584,688 figure is the author's claim).

Searches: 6 web searches used (budget about 35); none was refused. Other sources were opened by address. The following planned searches were not needed or not run: face perception at small sizes (another theme), isometric building generator libraries (found only the projection background; no MIT isometric building generator was identified, so none is claimed), c2pa-js (not checked), DiceBear PRNG algorithm.

## REFERENCES

1. DiceBear. [Definition schema reference (v3.2.0)](https://www.dicebear.com/create-styles/definition-schema/index.md). Read 2026-12-05.
2. DiceBear. [Create a style from scratch](https://www.dicebear.com/create-styles/from-scratch/index.md). Read 2026-12-05.
3. DiceBear. [`@dicebear/core` `core.ts` (createAvatar)](https://raw.githubusercontent.com/dicebear/dicebear/main/packages/%40dicebear/core/src/core.ts). Read 2026-12-05.
4. DiceBear. [Repository README (DiceBear 11, byte-identical ports)](https://github.com/dicebear/dicebear). Read 2026-12-05.
5. DiceBear. [`dicebear/styles`: official style definitions](https://github.com/dicebear/styles). Definition files `src/<style>.json` read raw 2026-12-05.
6. DiceBear. [Style licences](https://www.dicebear.com/licenses/). Counts as read 2026-12-05.
7. Measurements by the author of this report, 2026-12-05: SVG samples from `https://api.dicebear.com/9.x/<style>/svg?seed=<a..e>` and the official definition files in [5], analysed with `gzip -9` and a short script (scratch files prefixed `t4-`, not committed). Estimates are labelled in the text.
8. fangpenlin. [avataaars](https://github.com/fangpenlin/avataaars) (MIT; props and `Piece`). Read 2026-12-05.
9. Pablo Stanley. [Open Peeps](https://www.openpeeps.com/) (CC0). Read 2026-12-05.
10. Pablo Stanley. [Humaaans](https://www.humaaans.com/) (CC0). Read 2026-12-05.
11. [Multiavatar](https://github.com/multiavatar/Multiavatar). Read 2026-12-05.
12. [Universal LPC spritesheet character generator](https://github.com/jrconway3/Universal-LPC-spritesheet-character-generator). Read 2026-12-05.
13. WiiBrew. [Mii data](https://wiibrew.org/wiki/Mii_data). Read 2026-12-05.
14. Wikipedia. [Monk Skin Tone Scale](https://en.wikipedia.org/wiki/Monk_Skin_Tone_Scale) (ten hex values, CC BY 4.0, 2023). Secondary source; the scale's own site did not return its values.
15. Wikipedia. [Fitzpatrick scale](https://en.wikipedia.org/wiki/Fitzpatrick_scale). Read 2026-12-05.
16. Müller P, Wonka P, Haegler S, Ulmer A, Van Gool L. [Procedural modeling of buildings](https://www.doi.org/10.1145/1141911.1141931). ACM Trans. Graph. 25(3), 2006, 614-623 (SIGGRAPH 2006). Bibliographic details via the [SIGGRAPH history archive](https://history.siggraph.org/?p=113547); the full text was not read (the ACM page returned 403).
17. Wikipedia. [Shape grammar](https://en.wikipedia.org/wiki/Shape_grammar). Read 2026-12-05.
18. Wikipedia. [Isometric video game graphics](https://en.wikipedia.org/wiki/Isometric_video_game_graphics). Read 2026-12-05.
19. MDN. [`<use>`](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/use). Read 2026-12-05.
20. MDN. [`textLength`](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/textLength). Read 2026-12-05; the `lengthAdjust` value descriptions on that page were recalled by the reading tool from the SVG specification, not from the page.
21. [opentype.js](https://github.com/opentypejs/opentype.js) (MIT; about 120 kB per its README). Read 2026-12-05.
22. [Lucide](https://github.com/lucide-icons/lucide) (ISC; 1600+ icons per README). Read 2026-12-05.
23. [SVGO](https://github.com/svg/svgo) (MIT). Read 2026-12-05.
24. [VTracer](https://github.com/visioncortex/vtracer) (MIT; raster to SVG; Rust, Python, WASM). Read 2026-12-05.
25. Black Forest Labs. [FLUX.1 schnell model card](https://huggingface.co/black-forest-labs/FLUX.1-schnell) (Apache-2.0). Read 2026-12-05.
26. US Copyright Office. [Copyright and Artificial Intelligence, Part 2: Copyrightability](https://www.copyright.gov/newsnet/2025/1060.html) (January 2025); summary via [Reed Smith](https://www.reedsmith.com/articles/copyright-office-anticipated-part-two-report-ai-addressing-copyrightability/). The report PDF itself did not return readable text.
27. C2PA. [Technical specification 2.2](https://spec.c2pa.org/specifications/specifications/2.2/specs/C2PA_Specification.html). First 100,000 of 581,151 characters read (manifest, hard and soft binding, formats); the information-security section and SVG embedding appendix were not read.
28. Zhao X, Zhang K, Su Z, Vasan S, Grishchenko I, Kruegel C, Vigna G, Wang Y-X, Li L. [Invisible Image Watermarks Are Provably Removable Using Generative AI](https://arxiv.org/abs/2306.01953). arXiv 2306.01953.
29. Google Fonts Knowledge. [Optical size axis](https://fonts.google.com/knowledge/using_type/optical_size_axis). Read 2026-12-05.
30. Kenney. [Support and licence](https://kenney.nl/support) (CC0). Read 2026-12-05.
31. Twitter. [Twemoji](https://github.com/twitter/twemoji) (code MIT, graphics CC-BY 4.0). Read 2026-12-05.
32. Microsoft. [Fluent UI Emoji](https://github.com/microsoft/fluentui-emoji) (MIT). Read 2026-12-05.
