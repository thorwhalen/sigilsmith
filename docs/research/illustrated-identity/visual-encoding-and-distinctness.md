# Visual encoding and set distinctness for illustrated identity sets

*2026-12-05 · research for issue [#27](https://github.com/thorwhalen/sigilsmith/issues/27) (theme 3 of the illustrated-identity research) · public*

## Summary and recommendation

- **Put meaning on a few large, separable, preattentive channels, and keep everything else for identity.** Colour dominates shape and orientation in pop-out, and the literature summarised by Borgo et al. orders the common channels colour ≺ size ≺ shape ≺ orientation [1]. Facial features are not preattentive: eye size and eyebrow slant in Chernoff faces were searched serially [2]. So group goes on a large colour area (scarf, building body), role on a silhouette (hair or hat), a binary trait on a large accessory (glasses), and face details carry identity only.
- **A categorical colour channel holds about seven values that can be found at a glance, and at most about twelve that can be named.** Healey found seven isoluminant colours to be the maximum for rapid and accurate search [3]; Ware's often-quoted labelling advice is twelve named colours (secondary source) [4]. Beyond that, combine colour with a second channel, or fall back to a label.
- **Measure distinctness with a weighted city-block (Gower-style) distance over the generator's channels, worst case over colour-vision deficiencies.** For separable channels, perceived dissimilarity adds up channel by channel (city-block), not as a Euclidean norm [1][5]; Gower's coefficient is the standard form for mixed categorical and numeric attributes [6]. Colour terms use ΔE in OKLab, whose JND is 0.02 [7], taken as the minimum over normal, deutan and protan simulations [8].
- **Assign free channels by first-fit probing over hashed candidates, persisted, never reshuffled.** Max-min dispersion is NP-hard to approximate below a factor of two, and greedy farthest-point selection achieves two [9][10]; best-candidate sampling [11] is the incremental form. In sigilsmith the chosen candidate becomes part of the item's record, so adding or removing items never changes an existing image (the stability rule from the earlier report [12]).
- **Treat "differ in at least two salient channels" as a code-distance constraint and check its capacity.** By the Singleton bound [13], a space with salient channel sizes 6, 10, 8, 3, 6, 10 holds at most 8,640 items at minimum distance 2 but only 864 at distance 3 (own calculation below), so the issue's target of about 1,000 clearly distinct people fits a "≥ 2 salient differences" rule and does not fit "≥ 3".
- **Primary group as colour, secondary groups as up to about three pips at 32 px (estimate), the rest in the chart layer.** Set-visualisation research puts multi-membership into overlays (Bubble Sets, LineSets, KelpFusion) or matrices (UpSet) [14][15][16]; the avatar carries only what reads at a glance.
- **Two findings I did not expect.** Perceptual hashes (dHash, aHash) work on greyscale [17], so they would call two avatars that differ only in scarf colour duplicates; and a 10-hue OKLCH ring at fixed lightness, like the kernel palette's hue steps, collapses under deuteranopia (minimum ΔEOK 0.006, below the 0.02 JND; own calculation), while Okabe-Ito keeps 0.076 [18][19].

## How this report was built

In-house sources first: the earlier sigilsmith research [12], `src/node/preview.ts`, `src/features.ts`, `src/palette.ts`, the design proposal, the prior-art record for [#27](https://github.com/thorwhalen/sigilsmith/issues/27), and the READMEs and core sources of zodal-groups [20] and polytag [21]. Every DOI below was checked against Crossref (title, first author, venue, year). Findings come from full text where I could extract it (Healey 1996 [3], Borgo et al. [1], Morris et al. [2]), and otherwise from abstracts, author pages, documentation or secondary summaries, which the text marks. Library licences come from the npm registry. Numbers marked **own calculation** were computed for this report with a short script (OKLab conversion per [22], Machado matrices as shipped in culori [23]); numbers marked **estimate** are mine and should be measured with the preview harness. Six web searches were used; no search was refused. Two pages could not be fetched (the R2 sequence blog, a Ware chapter PDF) and are marked where used.

## What already exists (in-house)

**sigilsmith today.** `preview` renders each generator's images at 32 px over a grey background with resvg and reports, per generator, the minimum and median pairwise distance and a count of near-duplicate pairs; the distance is the root-mean-square difference of sRGB channels over all pixels, scaled to 0..1, and a pair counts as a near-duplicate below a fixed 0.05. It runs on the app's samples when there are at least 20, else on 150 synthetic items, capped at 400 items because the pairs grow as n². Feature sets (`src/features.ts`) are already a Bertin-style mapping layer: a schema of `numeric`, `ordinal`, `categorical` and `binary` dimensions, per-item vectors, and per-generator encodings (`range` interpolates, `map` looks up a level, `value` is a constant, lists fall through) that become the `features` layer of the plan, with provenance per param. `check` emits `SGS0803` when a dimension drives no param or when items with different features get identical params. The kernel palette maps a hash to OKLCH hue in integer degrees at fixed lightness and chroma (`src/palette.ts`). What is missing for [#27](https://github.com/thorwhalen/sigilsmith/issues/27): no colour-aware or CVD-aware metric, no parameter-space distance, no assignment of free channels against an existing set, and no multi-membership notion.

**zodal-groups** [20] stores membership as a flat set of edges and treats trees, tags and facets as projections; an item may sit in several groups (`otherLocations(item)`), and a family can be declared exclusive (`{ family: EXCLUSIVE }`, at most one value per item). Edge `order` is the order of members *within a group*, not a ranking of an item's groups, and `primaryPath` picks the shortest path to a node, which its own doc comment calls arbitrary. So zodal-groups has no "primary group" of an item: sigilsmith must take it from an exclusive family (for example a `department` family) or from an explicit field, and say which. **polytag** [21] reads tagged data in many formats into the same node and edge relation; it is the importer a builder skill would use to get memberships out of a host's data. **cutan** (an in-house animation package) has a pairwise silhouette IoU test for characters, the seed of the shape term in the distance below.

## 1. Visual variables and what each avatar channel can carry

### Bertin, Mackinlay, Munzner

Bertin split visual variables into planar (position) and retinal (size, colour, shape, orientation, texture, brightness) and rated them by four properties: associative, selective, ordered and quantitative [24], as summarised by Borgo et al., who add that practice and familiarity can make almost any shape selective [1]. Mackinlay turned this into the expressiveness and effectiveness criteria and a ranking of perceptual tasks per data type; for nominal data the ranking is position, colour hue, texture, connection, containment, density, colour saturation, shape, then length, angle, slope, area and volume [25] (ranking as reproduced in course material found by search; the paper itself I verified only at the citation level, and the ranking is a conjecture, not an experimental result). Cleveland and McGill supplied the experimental ranking for quantitative judgements (position on a common scale first, shading and colour saturation last) [26]. Munzner restates the same principles as expressiveness (match channel to attribute type: identity channels for categorical, magnitude channels for ordered) and effectiveness (the most important attribute gets the most effective channel), with spatial region, colour hue, motion and shape as identity channels [27] (from my reading of the book; not re-read for this report).

### Preattentive features and capacity

Healey's survey lists colour hue, size, line orientation, length, width, closure, curvature, density, intensity and several others as preattentive, and states that "the visual system favours colour over shape": random colour variation interferes with seeing shapes, and random shape variation does not interfere with seeing colour [28]. Borgo et al. give the consensus pop-out order colour ≺ size ≺ shape ≺ orientation and add that colour's lead is "much more noticeable" [1]. Healey and Enns review attention and visual memory for visualisation more broadly [29] (citation verified only).

**Colour capacity.** In Healey's experiments, three and five isoluminant colours were found in roughly constant time regardless of display size (mean response 459 to 661 ms, about 2.5% errors); seven and nine gave mixed results until colours were re-chosen to control colour distance, linear separation and colour category, after which seven worked, and the paper concludes that "seven isoluminant colours is the maximum we can display at one time, while still allowing rapid and accurate identification of any one of the colours" [3]. The main studies had 38 observers; the colour-category experiment had one (the author), which the paper acknowledges. Ware's labelling advice of twelve colours (red, green, yellow, blue, black, white, pink, cyan, grey, orange, brown, purple), derived from colour naming, is reported here from lecture notes, not the book [4]. The earlier sigilsmith report found that colour categories run out quickly in search [12].

**Size shrinks colour capacity.** Szafir's crowdsourced models show that perceived colour difference varies inversely with mark size and differs by mark type (points, bars, lines), with elongated marks easier [30]; Stone, Szafir and Setlur rescale CIELAB as a function of size for the same reason [31]. At 16 to 32 px, a scarf is a small elongated mark and a pip is a small point, so both need larger colour steps than a large swatch.

### Mapping avatar channels to attribute types

The table applies the sources above to the issue's parameter space. Level counts are **estimates** for 32 px and must be measured.

| Channel (people / buildings) | Bertin property | Attribute type it fits | Glanceable levels at 32 px (estimate) | Use |
|---|---|---|---|---|
| Scarf or clothing hue (building body hue) | associative, selective | categorical | ≤ 7 [3], up to ~12 if named [4] | primary group |
| Background or frame hue | associative, selective | categorical | same palette budget as scarf | alternative to scarf; never both for different attributes |
| Hair style or hat silhouette (roof shape) | selective with practice [1] | categorical | 4 to 6 strongly different silhouettes | role |
| Glasses, large accessory (sign, flag) | selective | binary or 2 to 4 levels | 2 to 4 | one trait |
| Lightness or saturation of a large area | ordered | ordinal | 3 to 4 | seniority, size class |
| Building height or width | ordered, quantitative | ordinal or numeric | 3 to 5 classes | group size (the issue's tower idea) |
| Pattern on scarf (stripes, dots) | selective at larger sizes | categorical | 2 to 3 at 32 px | redundant code for hue (CVD), or a secondary attribute at 64 px+ |
| Eye colour, eyebrows, mouth, nose, face shape | not preattentive [2] | none | – | identity only |
| Skin tone, hair colour | – | none | – | identity and diversity only |

Two rules follow that the literature does not state in these words. First, **never encode an attribute in skin tone, gendered features or expression**: mapping "role" to skin tone or "status" to a sad face would read as a judgement about people; these channels are for identity and balanced diversity (my recommendation, not a sourced finding). Second, **attention balance** [1]: the attribute users scan for most (usually the group) takes the strongest channel, colour.

## 2. Separable versus integral channels, and conjunctions

Garner's work separates dimensions a viewer can attend to one at a time (separable, such as size and colour) from those perceived as a whole (integral, such as the hue, saturation and lightness of one colour) [5] (citation verified; content via [1]). Borgo et al. state the consequence that matters for a distance: "the combined dissimilarity of closely integrated visual channels exhibits Euclidean distance √(da² + db²) ..., whereas that of separable visual channels exhibits city-block distance da + db", and conclude that effective glyphs use "a non-conflicting set of separable retinal variables" [1]. Separability is not symmetric in practice: Smart and Szafir found that mark shape influences perceived size and colour more than size and colour influence shape [32].

Conjunctions cost search time. Feature integration theory has a target defined by one feature popping out while a conjunction needs serial attention [33]; Guided Search refines this, with feature guidance able to make some conjunctions efficient [34], and later work lists five factors that guide attention (salience, feature guidance, scene structure, history, value) [35] (both at abstract or title level). Morris et al. tested Chernoff face features directly and found that "the perception of eye size, a specific face, eyebrow slant, and the combination eyebrow slant with eye size is a serial process (not pre-attentive)", with eye size and eyebrow slant the most accurate at two seconds of viewing, and that Chernoff faces "may not have a significant advantage" over other iconic displays [2].

**Implications.** (1) "Group X and role Y" is a conjunction and will not pop out; only single attributes on single channels will. That is acceptable: the use is recognition and filtering, and filtering can highlight. (2) Identity-only channels must not compete with encoding channels: a shirt in a hue close to another group's scarf colour invites misreading, so the group palette is **reserved**: no identity channel may draw a large area within the near-duplicate colour distance of any group colour (a palette partition). (3) Within the face, features are integral-ish and serial, which suits identity (people recognise a whole face) and argues against encoding meaning there.

## 3. Glyph design principles for compound glyphs

Borgo et al.'s survey [1] gathers the guidelines that apply to a parametric avatar:

- **Semantic relevance and natural mapping**: a metaphoric link between channel and concept helps learning and memory; but "visually realistic metaphors ... may have a negative impact on performance in visual search" and "would lose their discriminating capacity in low resolution". Game-quality detail is for 64 px and up; the encoding channels must survive at 32 px without it.
- **Chung et al.'s eight criteria** (as listed in the survey): typedness, visual orderability, channel capacity, separability, searchability, learnability, attention balance, focus and context. Orderability rules out using an arbitrary set of hair styles for an ordered attribute.
- **Redundant mapping** of important variables (one variable on two channels) and **importance-based mapping** (stronger channels for more important variables); Maguire et al. derive channel strength from a taxonomy of the terms to encode [36].
- **Grouped features**: variables mapped to perceptually grouped parts (the eyes of a Chernoff face [37]) are easier to tell apart than variables on unrelated features.

For sigilsmith this means a generator's manifest should declare each channel's type (categorical, ordered), its level count, its area at 32 px, and whether it is reserved for encoding or free for identity; the builder skill then matches attributes to channels by type and importance.

## 4. Colour: categorical palettes with maximal perceptual distance

**Difference formulas.** CIEDE2000 is the CIE's colour-difference formula [38], with known implementation pitfalls documented by Sharma et al. [39]. OKLab was designed to predict perceived lightness, chroma and hue with a simple model fitted to CAM16 and IPT data, and its author does not present it as a colour-difference metric [22]; CSS Color 4 nevertheless uses Euclidean distance in OKLab (deltaEOK) for gamut mapping and states that "one JND is an OkLCh difference of 0.02" [7]. A JND is the threshold for large patches side by side, not a categorical difference at a glance; In Healey's study, five colours spaced 88.2 ΔE*uv apart (CIELUV, neighbours on a circle) were found in parallel, while seven at 65.1 ΔE*uv gave mixed results until colour category was also controlled [3]. **Estimate:** treat ΔEOK ≥ 0.10 (five JNDs) between large-area colours, and larger for pips, as the starting near-duplicate threshold for colour, and calibrate it.

**Palette generation.** Glasbey et al. pick categorical colours sequentially, each maximally distant in CIELAB from those already chosen [40]; colorcet's implementation notes that the result is greedy, not globally optimal, offers light- and dark-background variants, and warns that narrowing the colour space reduces the number of meaningfully distinct colours [41]. A useful property follows from the greedy construction: **every prefix of a Glasbey sequence is itself a Glasbey palette**, so adding the k+1-th group never recolours groups 1..k. iWantHue works in CIELAB with hue, chroma and lightness constraints and offers force-vector and k-means spreading [42]. Colorgorical balances discriminability against preference [43], colour-naming models let a palette prefer colours with distinct names [44], and semantically resonant colour selection matches colours to category names such as "ocean" [45] (all three at title or summary level).

**Colour-vision deficiency.** About 8% of Caucasian men, 5% of Asian men and 4% of African men have red-green deficiency [18]. The Okabe-Ito palette (#E69F00, #56B4E9, #009E73, #F0E442, #0072B2, #D55E00, #CC79A7, plus black and grey) was designed to be unambiguous to people with and without it [18][19][46]. Machado et al.'s physiologically based model gives simulation matrices per deficiency and severity [8]; culori ships them [23].

**Own calculation** (ΔEOK, sRGB colours, Machado matrices at full severity applied in linear RGB):

| Palette | Normal min / median | Deuteranopia min | Protanopia min |
|---|---|---|---|
| Okabe-Ito, 7 colours (no black, grey) | 0.156 / 0.254 | 0.076 | 0.096 |
| OKLCH ring L 0.70, C 0.12, 6 hues | 0.120 / 0.208 | 0.010 | 0.045 |
| same, 8 hues | 0.092 / 0.170 | 0.014 | 0.041 |
| same, 10 hues | 0.074 / 0.194 | 0.006 | 0.028 |
| same, 12 hues | 0.062 / 0.170 | 0.010 | 0.024 |

A fixed-lightness hue ring puts pairs below one JND for deuteranopes from six hues up. The kernel's primary colour is such a ring (`src/palette.ts`: L 0.62, C 0.14, hue from the hash); at those settings 10 evenly spaced hues give a normal minimum of 0.073 and a deuteranopia minimum of 0.007 (own calculation). A group palette for [#27](https://github.com/thorwhalen/sigilsmith/issues/27) should therefore vary lightness as well as hue, be built by greedy maximin over the **minimum across normal, deutan and protan** distances, and pair hue with a pattern when it has more than about seven entries.

**JS libraries (verdicts).**

| Library | Licence (npm) | What it gives | Verdict |
|---|---|---|---|
| culori 4.0.2 [23] | MIT, 0 deps | OKLab/OKLCH, `differenceCiede2000`, `differenceEuclidean('oklab')`, `differenceItp`, `nearest`, CVD filters (Machado), tree-shakable `culori/fn` | **Use** in the builder (Node and browser tooling); keep it out of the kernel |
| chroma.js 3.3.0 [47] | BSD-3-Clause AND Apache-2.0, 0 deps | `chroma.deltaE` (CIEDE2000), `chroma.distance`, OKLab/OKLCH | Fine, but no CVD simulation; culori covers more |
| d3-color 3.1.1 [48] | ISC, 0 deps | Lab, HCL, cubehelix conversions; no difference function | Too little for this job |
| iwanthue 2.1.1 [42] | MIT, 1 dep | palette generation with constraints | Optional; a 30-line greedy maximin over a candidate grid in culori does the same and adds CVD |

The kernel keeps its own frozen OKLCH conversion (`src/palette.ts`); the 0.02 JND and the OKLab matrices are the same ones the kernel already uses, so a culori-based checker and the kernel agree on colour.

## 5. Set distinctness: dispersion, sampling and codes

### The problems and their names

Choosing n points to **maximise the minimum pairwise distance** is the *max-min dispersion* (p-dispersion) problem in facility location [49] and the *maximin distance design* in computer experiments [50]. Ravi, Rosenkrantz and Tayi showed that without the triangle inequality no polynomial approximation exists unless P = NP, and that a guarantee better than two is NP-hard (per the paper's summary) [9]. *Farthest-first traversal* (the greedy permutation: each new point as far as possible from those chosen) gives a factor-two approximation both for k-center clustering [51] and for max-min dispersion, in O(n²) distance computations [10]; Eldar et al. used it for progressive image sampling [52]. Mitchell's *best-candidate* algorithm draws k random candidates and keeps the one farthest from the existing samples, the incremental form used for blue-noise sampling [11] (title verified; method from my knowledge of the paper).

**Low-discrepancy sequences** (Halton [53], Sobol [54], the R2 sequence from the generalised golden ratio [55]) fill a continuous cube evenly and are open-ended: point n+1 never moves point n. Mapped to categorical levels by `floor(u · L)`, they give **balanced level counts per channel** (each skin tone and each hair colour used about equally), which is a diversity property the issue asks for. They do not guarantee a minimum distance once channels are coarse and categorical, so they are a sampler under a distance check, not a replacement for it. (I could not open the R2 page during this report; the description is from earlier reading.) Maximin designs can project badly onto subsets of factors; maximum projection (MaxPro) designs fix that and have a variant for qualitative factors [56] (abstract and package description only). The projection property matters here because users often compare items on one or two channels, not all of them.

### Distance on mixed categorical parameters

Gower's general coefficient averages per-variable dissimilarities in [0, 1] with weights: range-scaled absolute difference for numeric variables, 0 or 1 for categorical ones [6]. Two refinements fit avatars: replace the 0/1 categorical term with a **per-channel level-dissimilarity matrix** (ΔEOK between hair-colour swatches; 1 − IoU between hat silhouettes at 32 px, as in cutan's silhouette test), and set each channel's weight from its **visible area and salience at the target size**, since a 2-pixel earring difference is not a difference at 32 px. City-block aggregation is the right form for separable channels [1]. Plain **Hamming distance** [57] (number of differing channels) is the special case with unit weights and 0/1 terms.

### The coding-theory view

"Every pair differs in at least d salient channels" is a code with minimum Hamming distance d over a mixed alphabet. The Singleton bound [13], generalised to mixed alphabets, says the number of codewords is at most the product of the smallest n − d + 1 alphabet sizes (deleting any d − 1 coordinates must leave codewords distinct). **Own calculation** for an illustrative people space:

- Full space: skin 6, face 4, hair style 10, hair colour 8, eye colour 5, glasses 5, hat 6, scarf colour 10, scarf pattern 4, clothing 10, expression 4, accessory 6: N ≈ 2.76 × 10⁹ combinations.
- Salient at 32 px (estimate of which channels survive): skin 6, hair style 10, hair colour 8, glasses 3, hat 6, clothing 10: Ns = 86,400.
- Capacity at d = 2: ≤ 8,640 items; at d = 3: ≤ 864 items. A "differ in two salient channels" rule fits 1,000 people; "three" does not, unless more salient channels or levels are added.
- A cheap construction for d = 2: make one channel c a checksum, x_c = (Σ_{i≠c} x_i) mod q_c, with q_c ≥ every other alphabet size; two items differing in one channel then also differ in c (own derivation). It spends a channel on no meaning, so it suits the free channels only.

### Collision probabilities for random assignment

The birthday approximation gives P(some pair collides) ≈ 1 − exp(−n² / 2N) [58]. **Own calculation** with the space above:

| Items n | Exact collision in full space | Expected pairs differing in ≤ 1 channel (full space) | Expected pairs identical on the salient channels | P(at least one such pair) |
|---|---|---|---|---|
| 100 | ≈ 0 | 0.00 | 0.1 | 0.06 |
| 300 | ≈ 0 | 0.00 | 0.5 | 0.41 |
| 1,000 | 0.0002 | 0.01 | 5.8 | 0.997 |
| 3,000 | 0.0016 | 0.11 | 52 | ≈ 1 |

Exact collisions are not the risk; **look-alikes on the salient channels are**, and at 1,000 items pure hashing almost surely yields some. This is the quantitative case for constrained assignment, and it agrees with the earlier finding that near-collisions, not exact ones, fool viewers [12].

## 6. Checking rendered images

| Method | What it sees | Browser / JS | Verdict |
|---|---|---|---|
| RMS sRGB over pixels (today's `preview`) | colour and structure, pixel-aligned | trivial | Keep as a smoke test; not perceptual, threshold uncalibrated |
| dHash / aHash [17] | greyscale structure (9×8 or 8×8) | trivial | Misses colour-only differences: would flag two avatars differing only in scarf colour |
| pHash (DCT) [17] | greyscale frequencies; most accurate of the three in Krawetz's test but much slower | `sharp-phash` (MIT, Node) | Same blind spot for colour |
| blockhash [59] | block means, greyscale | `blockhash-core` (MIT) | Same blind spot |
| SSIM [60], MS-SSIM [61] | local luminance, contrast, structure | `ssim.js` (MIT, archived Dec 2023) [62] | Structure check only; colour blind as usually computed; archived library |
| S-CIELAB-style: blur at the viewing scale, then per-pixel ΔE [63] | colour and structure as seen at a size | 40 lines over culori | **Recommended image check**: render at 32 px, blur, per-pixel ΔEOK, take the mean or a high percentile |
| pixelmatch [64] | YIQ-weighted per-pixel difference with anti-alias detection | ISC, ~37 kB | Good for golden-image diffs, not for perceptual distance |
| LPIPS [65] | deep features calibrated to human 2AFC judgements | BSD-2; AlexNet backbone, would need ONNX export and onnxruntime-web (MIT, ~150 MB unpacked package) [66] | Offline calibration only |
| DreamSim [67] | ensemble of CLIP, DINO, OpenCLIP ViT-B/16 tuned to human similarity; single-branch variants ~3× faster | MIT | Too heavy for the browser (estimate: three ViT-B/16 backbones, hundreds of MB of weights); offline calibration only |

**The practical choice is a parameter-space metric calibrated against rendered distance.** Parameter distance costs microseconds per pair, works before anything is drawn (so the assignment loop can use it), and explains itself ("these two differ only in eye colour"). Its weights are fitted once per generator major: render a few thousand random pairs at 32 px, compute the blurred ΔEOK image distance, and fit the per-channel weights (non-negative least squares over per-channel term values); the same fit flags channels whose levels are not visible at that size (weight near zero). Stone et al. calibrate CIELAB against size-dependent crowdsourced data in the same spirit [31], and LPIPS shows the gold standard is human two-alternative judgements [65]; an optional small human test can later re-weight. The weights ship in the generator's manifest and are frozen with it.

## 7. Multi-membership

Set visualisation is surveyed by Alsallakh et al., who classify techniques into six families [14]; their companion browser lists Venn and Euler diagrams, overlays (region-based such as Bubble Sets, line-based such as LineSets and Kelp diagrams, glyph-based), node-link, matrix (UpSet among others) and aggregation-based techniques (Radial Sets among others) [68]. Bubble Sets draw isocontours around set members over an existing layout [15]; LineSets connect members of a set with a curve [69]; KelpFusion is a hybrid of the two [70]; UpSet shows intersections and their sizes as a matrix [16]; Radial Sets handle large overlapping sets [71]. None of these puts several memberships *on* one element at icon size; the survey's glyph-based overlays are the nearest, and I found no study of how many membership marks stay legible on a 32 px icon.

**Recommended pattern (partly estimate).**

1. **Primary group → the large reserved colour area** (scarf, building body). The primary group comes from an exclusive family in zodal-groups terms, or an explicit field; with neither, a declared rule (for example the group with most members) chosen in the config and shown by `explain`.
2. **Secondary groups → pips in one fixed slot** (scarf stripes or a pin cluster on a person, flags on a building), in the same reserved palette so they associate with the primary colours of other items [24], ordered by the group's palette index so the same set always looks the same. **Estimate:** at 32 px, a slot of about 8×8 px holds at most three pips of about 3 px with 1 px gaps; at 64 px about five. Small marks need larger colour differences [30], so pips draw from the most separated half of the palette, or carry a shape as well (CVD).
3. **Overflow → a "+" pip**, with the full list in a tooltip, a legend and the chart layer.
4. **The org chart, not the avatar, carries the full set structure**: Bubble Sets or KelpFusion over node positions for "show me everyone in team X", UpSet in the builder's analysis report to show which group combinations actually occur [16]. The builder skill's situation analysis should report the distribution of memberships per item (how many items have 1, 2, 3, more than 3 groups), since that decides whether three pips suffice.
5. **Distance with memberships**: the primary colour is one channel; the pip set is one channel with a set dissimilarity (Jaccard distance between the two items' secondary sets), weighted low because pips are small.

## 8. Deterministic hashing and stable assignment

sigilsmith's rule is that a released generator's output never changes and an item's image does not move under it (AGENTS.md; [12]). Greedy assignment against an existing set is order dependent by nature, so its result cannot be a pure function of the key. Three tools keep it stable:

- **Persist the decision, not the procedure.** The assigned free-channel params (or the probe index that produced them) are written to the item's record, the way stored images are already recorded; rendering stays `render(key, params)`, a pure function. Removing an item frees its region of the space without moving anyone. Adding an item only searches around the existing ones.
- **Candidates from the key.** Candidate i of an item is `params_i = sample(hash(key, i))`, so the search is reproducible from the key and the ordered set of existing records; this is open addressing applied to a perceptual space. Within a channel, picking the level by highest random weight (rendezvous hashing [72]) means that adding a level to a channel moves only the items that now prefer the new level, about 1/(L+1) of them, which is the same property consistent hashing gives caches [73]. It matters only for candidates not yet persisted, but it lets a generator extend a channel in a new major without reshuffling the candidate lists.
- **Prefix-stable palettes.** Group colours come from a fixed greedy (Glasbey-style) sequence and are assigned in group creation order and persisted, so a new group takes the next colour and no group changes colour [40][10].

When an item's *encoded* attribute changes (it moves to another team), only the encoded channel changes; its free channels stay, and the distance check reruns and warns instead of moving others.

## Recommended design for sigilsmith

### The distance function

For two parameter vectors a and b of one generator, over channels k with frozen weights w_k ≥ 0 from the calibration above:

```text
D(a, b) = Σ_k w_k · d_k(a_k, b_k) / Σ_k w_k            (weighted city-block, Gower-style)

d_k(x, y) =
  colour channel      min(1, min_{v ∈ {normal, deutan, protan}} ΔEOK(sim_v(x), sim_v(y)) / τ_colour)
  categorical shape   M_k[x][y]   (level-dissimilarity matrix; default 1 − IoU of the part's 32 px masks; 1 if not measured)
  ordinal             |rank(x) − rank(y)| / (L_k − 1)
  numeric             |x − y| / range_k
  binary              [x ≠ y]
  membership pips     Jaccard distance of the secondary sets

S(a, b) = #{ k salient : d_k(a_k, b_k) ≥ ½ }           (count of clearly different salient channels)
```

τ_colour starts at 0.10 ΔEOK for large areas (estimate) and is raised for small parts. "Salient" means the channel's calibrated weight is above a cut (for example 5% of the total). The manifest of each illustrated generator declares, per channel: kind, levels, swatch colours or masks, role (`encode` or `identity`), and weight.

### The assignment algorithm

```text
assign(item, records, gen, cfg):
    fixed  ← encodeFeatures(item)                    # Bertin mapping: existing feature-set layer
    free   ← gen.channels − keys(fixed) − cfg.pinned(item)
    peers  ← records                                  # all persisted items drawn by gen
    best   ← none
    for i in 0 .. cfg.probes − 1:                     # e.g. 64
        cand ← fixed ∪ sampleFree(hash(key(item), i), free)   # rendezvous pick per channel
        if violatesReservedPalette(cand, cfg.groupPalette): continue
        dmin ← min over p in peers of D(cand, p.params)
        smin ← min over p in peers of S(cand, p.params)
        if dmin ≥ τ_D and smin ≥ cfg.minSalientDiffs:          # e.g. 2
            return persist(item, cand, probe = i)              # first fit: stable, cheap
        if best is none or (smin, dmin) > best.score: best ← (cand, i, (smin, dmin))
    persist(item, best.cand, probe = best.i)
    warn SGS08xx "space saturated near <nearest peer>; add a channel or level, or accept"
```

For an initial batch, process items in canonical key order (reproducible); a builder may optionally run farthest-first over the batch to raise the minimum distance before the first persist, never after. Cost: probes × n distance evaluations per new item, microseconds each; 1,000 items × 64 probes × 1,000 peers is about 6 × 10⁷ term evaluations, seconds in Node (estimate). For balanced diversity, `sampleFree` may draw from an R2 point indexed by the item's ordinal instead of the hash, at the price of order dependence that persistence already absorbs.

### The near-duplicate threshold

- **Parameter space (primary, cheap, explainable):** a pair is a near-duplicate when `S(a, b) < minSalientDiffs` (default 2) or `D(a, b) < τ_D`. Derive τ_D from the space, not by hand: τ_D = the smallest D of a pair that differs in exactly one salient channel by one clearly visible step, so "one visible difference" is the floor. Report minimum D, the 1st percentile, the count of near-duplicate pairs and the nearest pairs by name, as `preview` does today.
- **Rendered (secondary, check of the model):** blurred ΔEOK at 32 px over normal and simulated deuteranopia renders; report the rank correlation between parameter D and rendered distance per generator, and fail calibration when it drops (a sign the weights no longer describe the art).
- **Capacity check up front:** before assigning, compute the Singleton bound of the salient sub-space for `minSalientDiffs` and the expected look-alike pairs from the birthday estimate for the app's item count; refuse or warn when the requested set cannot fit.
- Keep today's RGB metric for the hash generators; the new metric applies where a generator declares channels.

### The multi-membership encoding pattern

Primary group on the reserved large colour area; up to three secondary pips at 32 px (five at 64 px, estimates to measure), same reserved palette, ordered by palette index, a "+" pip on overflow; group colours from a prefix-stable CVD-checked greedy palette, varying lightness as well as hue, paired with a pattern beyond about seven groups; identity channels barred from the group palette; full membership shown in the chart layer (Bubble Sets or KelpFusion) and in tooltips, not on the avatar. The primary group is read from an exclusive zodal-groups family or an explicit field, and the rule is declared in config.

## Standard terminology

Visual variables (Bertin's retinal variables), marks and channels, expressiveness and effectiveness, associative / selective / ordered / quantitative, identity versus magnitude channels, preattentive processing, pop-out, feature versus conjunction search, separable versus integral dimensions, glyph and glyph design criteria, redundant encoding, attention balance, categorical (qualitative) palette, ΔE, CIEDE2000, deltaEOK, just-noticeable difference (JND), colour-vision deficiency (CVD) simulation, semantically resonant colours, max-min (p-)dispersion problem, maximin distance design, farthest-first traversal (greedy permutation), best-candidate sampling, low-discrepancy (quasi-random) sequence, maximum projection design, Gower distance, Hamming distance, minimum-distance code, Singleton bound, birthday bound, perceptual hash, near-duplicate detection, S-CIELAB, set visualisation (element-based, overlay, matrix), polyhierarchy and multi-membership, exclusive family, rendezvous (highest-random-weight) hashing, consistent hashing.

## Open questions

1. Which channels are actually salient at 16 and 32 px for the chosen art style? Only a render-and-fit calibration (section 6) answers this; the table in section 1 is an estimate.
2. τ_colour and the pip count at 32 px need a measurement, ideally a short human test (the earlier report also proposed one [12]).
3. Should the assignment record store params or the probe index? Params survive a change of candidate sampler; the probe index is smaller and keeps the record meaningless without the generator. This report leans to params.
4. How should the primary group be chosen when the host has no exclusive family? A config rule is proposed; a host may prefer to ask the user.
5. Is "≥ 2 salient differences" the right default? The literature gives no number for avatars; it rests on the code-capacity arithmetic and on the earlier finding that viewers compare the big picture [12].
6. Buildings and tool objects have different salient channels (silhouette, height, roof, sign colour); the same machinery applies, but their channel tables are still to be written.

## REFERENCES

1. [Borgo R, Kehrer J, Chung DHS, Maguire E, Laramee RS, Hauser H, Ward M, Chen M. Glyph-based visualization: foundations, design guidelines, techniques and applications. Eurographics 2013 State of the Art Reports. 2013:39-63.](https://doi.org/10.2312/conf/EG2013/stars/039-063) Full text: [author copy](https://people.cs.nott.ac.uk/pszrsl/research/star/glyph/borgo13glyph.pdf).
2. [Morris CJ, Ebert DS, Rheingans P. Experimental analysis of the effectiveness of features in Chernoff faces. Proc SPIE 3905, 28th AIPR Workshop. 2000:12-17.](https://doi.org/10.1117/12.384865) Full text: [author copy](https://engineering.purdue.edu/~ebertd/papers/Chernoff_990402.PDF).
3. [Healey CG. Choosing effective colours for data visualization. Proc IEEE Visualization '96. 1996:263-270.](https://doi.org/10.1109/VISUAL.1996.568118) Full text: [UBC TR-96-10](https://www.cs.ubc.ca/sites/default/files/tr/1996/TR-96-10_0.pdf).
4. [Stasko J. Perception (lecture notes, CS 7450), reporting Ware's twelve recommended labelling colours after Post and Greene 1986. Georgia Tech; 2013. Secondary source for: Ware C. Information Visualization: Perception for Design.](https://faculty.cc.gatech.edu/~stasko/7450/13/Notes/perception.pdf)
5. [Garner WR, Felfoldy GL. Integrality of stimulus dimensions in various types of information processing. Cogn Psychol. 1970;1(3):225-241.](https://doi.org/10.1016/0010-0285(70)90016-2)
6. [Gower JC. A general coefficient of similarity and some of its properties. Biometrics. 1971;27(4):857-871.](https://doi.org/10.2307/2528823)
7. [W3C. CSS Color Module Level 4, section on gamut mapping and deltaEOK ("one JND is an OkLCh difference of 0.02").](https://www.w3.org/TR/css-color-4/)
8. [Machado GM, Oliveira MM, Fernandes LAF. A physiologically-based model for simulation of color vision deficiency. IEEE Trans Vis Comput Graph. 2009;15(6):1291-1298.](https://doi.org/10.1109/TVCG.2009.113)
9. [Ravi SS, Rosenkrantz DJ, Tayi GK. Heuristic and special case algorithms for dispersion problems. Oper Res. 1994;42(2):299-310.](https://doi.org/10.1287/opre.42.2.299)
10. [Wikipedia. Farthest-first traversal (k-center, max-min dispersion, approximation factor two).](https://en.wikipedia.org/wiki/Farthest-first_traversal)
11. [Mitchell DP. Spectrally optimal sampling for distribution ray tracing. Proc SIGGRAPH '91. 1991:157-164.](https://doi.org/10.1145/122718.122736)
12. [sigilsmith. Identity, images and memory: background research for sigilsmith. docs/research/identity-and-images.md. 2026.](../identity-and-images.md)
13. [Singleton R. Maximum distance q-nary codes. IEEE Trans Inf Theory. 1964;10(2):116-118.](https://doi.org/10.1109/TIT.1964.1053661)
14. [Alsallakh B, Micallef L, Aigner W, Hauser H, Miksch S, Rodgers P. The state-of-the-art of set visualization. Comput Graph Forum. 2016;35(1):234-260.](https://doi.org/10.1111/cgf.12722)
15. [Collins C, Penn G, Carpendale S. Bubble Sets: revealing set relations with isocontours over existing visualizations. IEEE Trans Vis Comput Graph. 2009;15(6):1009-1016.](https://doi.org/10.1109/TVCG.2009.122)
16. [Lex A, Gehlenborg N, Strobelt H, Vuillemot R, Pfister H. UpSet: visualization of intersecting sets. IEEE Trans Vis Comput Graph. 2014;20(12):1983-1992.](https://doi.org/10.1109/TVCG.2014.2346248)
17. [Krawetz N. Kind of like that (dHash, with aHash and pHash compared). The Hacker Factor Blog. 2013 Jan 21.](https://www.hackerfactor.com/blog/index.php?/archives/529-Kind-of-Like-That.html)
18. [Okabe M, Ito K. Color Universal Design (CUD): how to make figures and presentations that are friendly to colorblind people. 2002, revised 2008.](https://jfly.uni-koeln.de/color/)
19. [Wong B. Points of view: color blindness. Nat Methods. 2011;8(6):441.](https://doi.org/10.1038/nmeth.1618)
20. [i2mint/zodal-groups: folders and subfolders without "an item can only be in one place" (README and groups-core source).](https://github.com/i2mint/zodal-groups)
21. [i2mint/polytag: folders that overlap and tags that nest (README).](https://github.com/i2mint/polytag)
22. [Ottosson B. A perceptual color space for image processing (Oklab). 2020.](https://bottosson.github.io/posts/oklab/)
23. [culori 4.0.2, MIT (npm). API: difference functions, nearest, CVD filters after Machado et al.](https://culorijs.org/api/)
24. [Bertin J. Semiology of Graphics: Diagrams, Networks, Maps. Berg WJ, transl. Madison: University of Wisconsin Press; 1983 (French original 1967). Content cited via Borgo et al.](https://search.worldcat.org/search?q=Semiology+of+Graphics+Bertin)
25. [Mackinlay J. Automating the design of graphical presentations of relational information. ACM Trans Graph. 1986;5(2):110-141.](https://doi.org/10.1145/22949.22950) Ranking as reproduced in [UW CSE512 lecture slides](https://courses.cs.washington.edu/courses/cse512/14wi/lectures/CSE512-Design.pdf).
26. [Cleveland WS, McGill R. Graphical perception: theory, experimentation, and application to the development of graphical methods. J Am Stat Assoc. 1984;79(387):531-554.](https://doi.org/10.1080/01621459.1984.10478080)
27. [Munzner T. Visualization Analysis and Design. Boca Raton: CRC Press; 2014.](https://doi.org/10.1201/b17511)
28. [Healey CG. Perception in visualization (web survey of preattentive features and feature hierarchy). NC State University.](https://www.csc2.ncsu.edu/faculty/healey/PP/)
29. [Healey CG, Enns JT. Attention and visual memory in visualization and computer graphics. IEEE Trans Vis Comput Graph. 2012;18(7):1170-1188.](https://doi.org/10.1109/TVCG.2011.127)
30. [Szafir DA. Modeling color difference for visualization design. IEEE Trans Vis Comput Graph. 2018;24(1):392-401.](https://doi.org/10.1109/TVCG.2017.2744359) Project page: [VisColors](https://cmci.colorado.edu/visualab/VisColors/).
31. [Stone M, Szafir DA, Setlur V. An engineering model for color difference as a function of size. Color and Imaging Conference. 2014;22:253-258.](https://doi.org/10.2352/CIC.2014.22.1.art00045)
32. [Smart S, Szafir DA. Measuring the separability of shape, size, and color in scatterplots. Proc CHI 2019:1-14.](https://doi.org/10.1145/3290605.3300899)
33. [Treisman AM, Gelade G. A feature-integration theory of attention. Cogn Psychol. 1980;12(1):97-136.](https://doi.org/10.1016/0010-0285(80)90005-5)
34. [Wolfe JM. Guided Search 2.0: a revised model of visual search. Psychon Bull Rev. 1994;1(2):202-238.](https://doi.org/10.3758/BF03200774)
35. [Wolfe JM, Horowitz TS. Five factors that guide attention in visual search. Nat Hum Behav. 2017;1:0058.](https://doi.org/10.1038/s41562-017-0058)
36. [Maguire E, Rocca-Serra P, Sansone SA, Davies J, Chen M. Taxonomy-based glyph design, with a case study on visualizing workflows of biological experiments. IEEE Trans Vis Comput Graph. 2012;18(12):2603-2612.](https://doi.org/10.1109/TVCG.2012.271)
37. [Chernoff H. The use of faces to represent points in k-dimensional space graphically. J Am Stat Assoc. 1973;68(342):361-368.](https://doi.org/10.1080/01621459.1973.10482434)
38. [Luo MR, Cui G, Rigg B. The development of the CIE 2000 colour-difference formula: CIEDE2000. Color Res Appl. 2001;26(5):340-350.](https://doi.org/10.1002/col.1049)
39. [Sharma G, Wu W, Dalal EN. The CIEDE2000 color-difference formula: implementation notes, supplementary test data, and mathematical observations. Color Res Appl. 2005;30(1):21-30.](https://doi.org/10.1002/col.20070)
40. [Glasbey C, van der Heijden G, Toh VFK, Gray A. Colour displays for categorical images. Color Res Appl. 2007;32(4):304-309.](https://doi.org/10.1002/col.20327)
41. [colorcet (HoloViz). Categorical colormaps: Glasbey palettes, light and dark variants.](https://colorcet.holoviz.org/user_guide/Categorical.html)
42. [médialab Sciences Po. iWantHue: theory (palette generation in CIELAB, force vector and k-means); npm iwanthue 2.1.1, MIT.](https://medialab.github.io/iwanthue/theory/)
43. [Gramazio CC, Laidlaw DH, Schloss KB. Colorgorical: creating discriminable and preferable color palettes for information visualization. IEEE Trans Vis Comput Graph. 2017;23(1):521-530.](https://doi.org/10.1109/TVCG.2016.2598918)
44. [Heer J, Stone M. Color naming models for color selection, image editing and palette design. Proc CHI 2012:1007-1016.](https://doi.org/10.1145/2207676.2208547)
45. [Lin S, Fortuna J, Kulkarni C, Stone M, Heer J. Selecting semantically-resonant colors for data visualization. Comput Graph Forum. 2013;32(3pt4):401-410.](https://doi.org/10.1111/cgf.12127)
46. [R Core Team. grDevices palette.colors(), "Okabe-Ito" hex values (source file colorstuff.R).](https://github.com/wch/r-source/blob/trunk/src/library/grDevices/R/colorstuff.R)
47. [chroma.js 3.3.0, BSD-3-Clause AND Apache-2.0 (npm). Documentation: deltaE (CIEDE2000), distance, OKLab/OKLCH.](https://gka.github.io/chroma.js/)
48. [d3-color 3.1.1, ISC (npm).](https://www.npmjs.com/package/d3-color)
49. [Kuby MJ. Programming models for facility dispersion: the p-dispersion and maxisum dispersion problems. Geogr Anal. 1987;19(4):315-329.](https://doi.org/10.1111/j.1538-4632.1987.tb00133.x)
50. [Johnson ME, Moore LM, Ylvisaker D. Minimax and maximin distance designs. J Stat Plan Inference. 1990;26(2):131-148.](https://doi.org/10.1016/0378-3758(90)90122-B)
51. [Gonzalez TF. Clustering to minimize the maximum intercluster distance. Theor Comput Sci. 1985;38:293-306.](https://doi.org/10.1016/0304-3975(85)90224-5)
52. [Eldar Y, Lindenbaum M, Porat M, Zeevi YY. The farthest point strategy for progressive image sampling. IEEE Trans Image Process. 1997;6(9):1305-1315.](https://doi.org/10.1109/83.623193)
53. [Halton JH. On the efficiency of certain quasi-random sequences of points in evaluating multi-dimensional integrals. Numer Math. 1960;2(1):84-90.](https://doi.org/10.1007/BF01386213)
54. [Sobol' IM. On the distribution of points in a cube and the approximate evaluation of integrals. USSR Comput Math Math Phys. 1967;7(4):86-112.](https://doi.org/10.1016/0041-5553(67)90144-9)
55. [Roberts M. The unreasonable effectiveness of quasirandom sequences (the R2 sequence). Extreme Learning blog. 2018. Not reachable during this report.](https://extremelearning.com.au/unreasonable-effectiveness-of-quasirandom-sequences/)
56. [Joseph VR, Gul E, Ba S. Maximum projection designs for computer experiments. Biometrika. 2015;102(2):371-380.](https://doi.org/10.1093/biomet/asv002) Package: [MaxPro on CRAN](https://cran.r-project.org/package=MaxPro).
57. [Hamming RW. Error detecting and error correcting codes. Bell Syst Tech J. 1950;29(2):147-160.](https://doi.org/10.1002/j.1538-7305.1950.tb00463.x)
58. [Wikipedia. Birthday problem (approximation 1 − exp(−n²/2N)).](https://en.wikipedia.org/wiki/Birthday_problem)
59. [Yang B, Gu F, Niu X. Block mean value based image perceptual hashing. Proc IIH-MSP 2006:167-172.](https://doi.org/10.1109/IIH-MSP.2006.265125) JS: [blockhash-core, MIT](https://www.npmjs.com/package/blockhash-core).
60. [Wang Z, Bovik AC, Sheikh HR, Simoncelli EP. Image quality assessment: from error visibility to structural similarity. IEEE Trans Image Process. 2004;13(4):600-612.](https://doi.org/10.1109/TIP.2003.819861)
61. [Wang Z, Simoncelli EP, Bovik AC. Multiscale structural similarity for image quality assessment. Proc 37th Asilomar Conf Signals Syst Comput. 2003:1398-1402.](https://doi.org/10.1109/ACSSC.2003.1292216)
62. [obartra/ssim (ssim.js 3.5.0, MIT; archived 2023-12-07).](https://github.com/obartra/ssim)
63. [Zhang X, Wandell BA. A spatial extension of CIELAB for digital color-image reproduction. J Soc Inf Disp. 1997;5(1):61-63.](https://doi.org/10.1889/1.1985127)
64. [pixelmatch 8.0.0, ISC (npm).](https://www.npmjs.com/package/pixelmatch)
65. [Zhang R, Isola P, Efros AA, Shechtman E, Wang O. The unreasonable effectiveness of deep features as a perceptual metric. Proc CVPR 2018.](https://arxiv.org/abs/1801.03924) Code: [richzhang/PerceptualSimilarity, BSD-2-Clause](https://github.com/richzhang/PerceptualSimilarity).
66. [onnxruntime-web 1.31.1, MIT (npm).](https://www.npmjs.com/package/onnxruntime-web)
67. [Fu S, Tamir N, Sundaram S, Chai L, Zhang R, Dekel T, Isola P. DreamSim: learning new dimensions of human visual similarity using synthetic data. NeurIPS 2023.](https://arxiv.org/abs/2306.09344) Code: [ssundaram21/dreamsim, MIT](https://github.com/ssundaram21/dreamsim).
68. [Alsallakh B, et al. SetViz: a browser of set visualization techniques (companion to the survey).](http://www.cvast.tuwien.ac.at/SetViz)
69. [Alper B, Riche NH, Ramos G, Czerwinski M. Design study of LineSets, a novel set visualization technique. IEEE Trans Vis Comput Graph. 2011;17(12):2259-2267.](https://doi.org/10.1109/TVCG.2011.186)
70. [Meulemans W, Riche NH, Speckmann B, Alper B, Dwyer T. KelpFusion: a hybrid set visualization technique. IEEE Trans Vis Comput Graph. 2013;19(11):1846-1858.](https://doi.org/10.1109/TVCG.2013.76)
71. [Alsallakh B, Aigner W, Miksch S, Hauser H. Radial Sets: interactive visual analysis of large overlapping sets. IEEE Trans Vis Comput Graph. 2013;19(12):2496-2505.](https://doi.org/10.1109/TVCG.2013.184)
72. [Thaler DG, Ravishankar CV. Using name-based mappings to increase hit rates. IEEE/ACM Trans Netw. 1998;6(1):1-14.](https://doi.org/10.1109/90.663936)
73. [Karger D, Lehman E, Leighton T, Panigrahy R, Levine M, Lewin D. Consistent hashing and random trees. Proc STOC 1997:654-663.](https://doi.org/10.1145/258533.258660)
