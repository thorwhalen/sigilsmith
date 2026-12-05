# Illustrated identity sets: prior-art record

*2026-12-05 · for issue #27 · public, generic part of the record*

```text
prior-art: extend sigilsmith (external generator seam, preview metrics, feature-set mapping) + extract
why: sigilsmith already has the generator seam for outside modules (0.5.0), the feature-set / Bertin mapping (skills/sigilsmith/references/features.md, src/features.ts) and min-pairwise-distance and collision metrics (src/node/preview.ts); nothing in the ecosystem draws composable faces, buildings or tool objects.
need: illustrated identity sets (cartoon avatars >= 1,000 distinguishable, buildings for groups, objects for tools) plus builder skills (Bertin mapping, maximin assignment, perceptual distinctness, multi-membership encoding, a custom-image mark). Phrasings: "illustrated avatar generator cartoon face parametric identity set"; "identicon avatar distinctness perceptual distance maximin assignment visual variables Bertin"; "multi-membership polyhierarchy visual encoding group building icon".
components:
  sigilsmith external generator seam - extend - src/node/extensions.ts, src/node/host-module.ts - new generators as extras; kernel untouched; frozen-output rule applies
  sigilsmith preview - extend - src/node/preview.ts, src/node/raster.ts - raster distance today; parameter-space and perceptual distance are the gap
  sigilsmith feature sets - extend - skills/sigilsmith/references/features.md, src/features.ts - attribute-to-channel mapping exists for glyph@1; extend to the new generators' channels
  sigilsmith DiceBear transport - compose - docs/design/proposal.md - whole avatars only, not our own parameter space
  i2mint/zodal-groups - compose - multi-membership model (items arrive with several groups); the visual encoding of it belongs here
  i2mint/polytag - compose - polyhierarchy / tagging vocabulary
  reeleehq/cutan characters - not a home, mine ideas - colour roles per part, a silhouette (IoU) distinctness test, a machine-readable DiceBear style licence table
  reeleehq/facewise - not a home - face detection, no generation
extract:
  docs/research/generator-survey.md | avatar and identicon libraries, licences (DiceBear style split, Multiavatar restrictions) | extract
  docs/research/identity-and-images.md | picture superiority, visual search channels hold few categories | extract
  docs/research/agent-first-design.md | preview metrics so agents need not rely on vision | cite
  docs/research/builder-pattern-and-distribution.md | frozen majors, DiceBear definition schema | cite
  zodal-groups research on polyhierarchy and navigation UX | why trees break under multi-membership | extract
next: do-research on face perception at small sizes, perceptual distance and maximin assignment over mixed parameters, composable part kits for faces / buildings / objects and their licences, generation architecture; then a design note in docs/design/
not checked: full text of some in-house character-art notes; polytag research in depth
```

Research commissioned from this record: [illustrated-identity/](illustrated-identity/).
