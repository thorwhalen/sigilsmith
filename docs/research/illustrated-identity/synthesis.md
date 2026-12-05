# Illustrated identity sets: synthesis of the research

*2026-12-05 · scope: asset sets and licences, face perception, visual encoding and distinctness, generation and marking · requested for: issue [#27](https://github.com/thorwhalen/sigilsmith/issues/27) (cartoon people, buildings for groups, objects for tools, with builder skills)*

## Summary and recommendation

1. **Identity at list sizes is carried by a few large features.** Below about 48 px a face reads only through the hair or headwear silhouette, hair colour, large colour areas (the top), facial-hair mass and bold glasses; eyes, brows, expression and small accessories vanish [2]. Every design decision below follows from this.
2. **Split the channels into identity channels and meaning channels, and never mix them.** Meaning (group, and at most one more attribute) goes on one large, separable colour area outside the face: a scarf, a collar or a background ring, with at most 7 categories that stay distinct under colour blindness, doubled by a second cue [2][3]. Identity goes on hair silhouette, hair colour, top colour (when it carries no meaning), facial hair, glasses and face shape. Hair, skin tone, face shape and expression never carry meaning [2].
3. **Skin tone is representation, not code.** Sample it uniformly over a documented scale (the 10-step Monk scale is the candidate [4]); count it as about 3 discriminable groups at 24 px, never as an encoding channel [2].
4. **Expression is fixed** (one friendly face per kit). Expression is processed apart from identity and changes per mood; as an identity channel it would confuse readers [2].
5. **Hashing alone cannot give 1,000 distinct faces at small sizes.** With hashed parameters at 24 to 32 px, about 350 identical pairs are expected among 1,000 people; the first look-alike pair is likely by about 45 people [2]. The builder therefore **assigns** identity codes per population with a minimum distance of 2 salient channels, and **persists** them, so an item's face never changes when others are added [2][3]. Rendering stays deterministic from the stored parameters.
6. **Distinctness is a parameter-space distance, calibrated against renders.** A Gower-style weighted sum of per-channel differences, with colour difference taken as the worst case across normal, deutan and protan simulation in OKLab; a near-duplicate is a pair differing in fewer than 2 salient channels. Rendered distance (blurred ΔEOK at 32 px) is the check of the weights [3].
7. **Multi-membership:** primary group on the meaning colour area, up to about 3 secondary pips at 32 px (5 at 64 px; estimates to measure), a "+" pip on overflow; the full membership belongs in the chart and the tooltip, not the face [3]. A group's colour is the same on its building and on its members, which ties the three categories together.
8. **Art: one style for all three categories, hand-drawn parts with parametric colour and placement.** Parts in a subset of the DiceBear definition JSON (slots, weighted parts, `hides`, colour roles) rendered by our own small renderer with sigilsmith's seeded RNG; anchors as a sidecar [4][1]. CC0 sources exist for people (DiceBear `open-peeps`, now one of 50 CC0 styles) but none for buildings, so buildings are drawn in-house (a floors-by-bays split grammar in front view, size class to height, a name sign at 64 px and up) [1][4]. Objects are icons framed in the kit style; Fluent Emoji (MIT) is the bundled fallback [1].
9. **Line-art styles fail at small sizes.** A contact sheet of 12 DiceBear styles at 96 and 32 px (rendered for this synthesis) shows the monochrome styles (`lorelei`, `notionists`) collapsing to the same dark blob at 32 px, while flat coloured styles keep their identity; the coloured styles that read best (`micah`, `toon-head`, `big-ears`) are CC BY 4.0, so a credits mechanism or an in-house kit is needed.
10. **Custom images carry a mark baked into the delivered image.** Apps receive a bare `src` from `useSigil`, so a mark drawn only by `<Sigil>` can be bypassed; a frozen `markCustom` wrapper (the `screenshot@1` technique: embed the raster, draw the mark last) with no option to disable it is the realistic form of "cannot be removed" [4]. Whether it also applies to an app's own pictures (`pictureRecord`) is a product question.
11. **Versioning:** a kit's parts, weights and renderer are part of a generator major; adding parts is a new major. Picking parts by stable id makes later majors cheap [4].

**Build order:** distinctness metric and assignment in Node (extends `preview`), then `people@1` with an in-house flat-colour kit, then `buildings@1`, `objects@1`, then the mark. Each generator ships a channel table (kind, levels, role `encode`/`identity`, weight).

## Where the reports agree and where they conflict

- **Role encoding.** The visual-encoding report puts role on a silhouette [3]; the face-perception report forbids meaning on hair, the strongest silhouette [2]. Resolution: role goes on a silhouette outside the face (a held prop, a collar or a badge shape), never on hair or headwear.
- **How many salient differences.** Both reports land on 2 as the default; 3 does not fit 1,000 people at small sizes [2][3]. Neither has an empirical threshold for cartoon busts; it is an estimate to validate.
- **Top colour.** Identity channel when the scarf or ring carries meaning; otherwise meaning. The capacity arithmetic needs it as identity to reach 1,000 at 24 to 32 px [2].
- **Store parameters or probe index.** The visual-encoding report leans to storing parameters (they survive a change of sampler) [3]; this synthesis agrees.

## Things nobody asked that matter

- **The kernel's hue-ring palette collapses for deuteranopes** (fixed lightness) [3]. It is frozen in released generators, so the new generators get their own CVD-checked palette; a separate issue should record it for a future palette major.
- **One item in several groups keeps one face.** An item involved in several teams is drawn with the same identity everywhere; only the group marks differ (identity follows the item, meaning follows its memberships). No view should label the copies as copies.
- **Diversity of the population is a product claim**: document the sampling and show it in `preview` [4].
- **The "reads as a face" test** can reuse an open face detector on renders at each size as a crude machine check [2].

## Open questions

1. Which channels are actually salient for the chosen art at 24 and 32 px: a render-and-fit calibration answers it, ideally plus a short human same/different test [2][3].
2. The art direction itself (in-house flat-colour kit, a remix of `open-peeps`, or commissioned): a visual-design decision with a mock-up, then a design review.
3. Does the mark apply to an app's own pictures or only to user uploads? (Default proposed: user uploads only.)
4. Where the assignment registry lives for an app (a JSON file next to the config is the default proposal), and how it is reviewed.

## REFERENCES

[1] [Asset sets and licences for illustrated identity sets: sigilsmith research, 2026-12-05](asset-sets-and-licences.md)
[2] [Face perception at small sizes: sigilsmith research, 2026-12-05](face-perception.md)
[3] [Visual encoding and set distinctness: sigilsmith research, 2026-12-05](visual-encoding-and-distinctness.md)
[4] [Procedural generation and marking custom images: sigilsmith research, 2026-12-05](procedural-generation-and-marking.md)
