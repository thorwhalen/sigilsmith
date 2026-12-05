# Illustrated identity sets: where they live (new-package gate)

*2026-12-05 · for [#27](https://github.com/thorwhalen/sigilsmith/issues/27) · follows [the prior-art record](illustrated-identity-prior-art.md)*

```text
verdict: Q1 extend sigilsmith | Q2 build-new (own kit renderer + small OKLab helper; @dicebear/styles as a pinned devDependency only; vendor a Fluent Emoji subset) | Q3 not reached
why: @dicebear/core 11.2.0 bundles to 32.5 kB gzip (lite 14.3 kB) against a ~4.2 kB sigilsmith kernel, and the goldens need sigilsmith's own RNG; the external-module seam forces hyphenated ids (SGS0113), infers params from defaults (no slot enums), forbids userSettings dials (SGS0114) and only declares sizes, so in-repo extras are first-class while the seam is not
home: src/kit/ (renderer of a DiceBear-schema subset plus an x- sidecar), src/extras/{people,buildings,objects}/ (meta/v1/manifest, lazy subpaths), src/node/preview.ts + features.ts (slot mapping, maximin, parameter-space and OKLab distinctness), scripts/build-kits.mjs (offline: read a CC0 definition, check meta.license, SVGO, precision, content hash, credits)
components:
  sigilsmith extras (screenshot@1) - extend - src/extras/, tsup.config.ts, scripts/measure-sizes.mjs already measures extras/*
  sigilsmith external seam - gap - src/node/extensions.ts: no exported params schema (enums), no userSettings dials, declared-only gzipBytes; file before any split
  sigilsmith preview / features - extend - raster minDistance today; extensions register into BUILTIN_BY_REF
  sigilsmith palette - compose - src/palette.ts has OKLCH->hex only (frozen); hex->OKLab and deltaE go in a new Node-side module
  faceover (public) - precedent - a Fluent Emoji Flat subset copied at a pinned commit with its LICENSE and a SOURCES.md
candidates:
  @dicebear/core 11.2.0 | MIT | 0 deps | 32.5 kB gzip bundle, lite 14.3 kB | overkill | study
  @dicebear/collection 9.4.2 | MIT | lags core 11 | avoid
  @dicebear/styles 11.2.0 | per-style licence | 10.5 MB | data source | pinned devDependency, build-time only, CC0 checked per file
  @dicebear/schema 3.2.0 | MIT | 131 kB | study (write the subset as zod in src/node)
  fluentui-emoji (npm) 1.3.0 | MIT | 119.8 MB, third-party repackage | avoid; copy a subset from microsoft/fluentui-emoji at a pinned commit
  lucide-static 1.88.0 | ISC | 60 MB | study / copy a subset if chosen over Fluent
  culori 4.0.2 | MIT | 1.1 MB | overkill for one ~20-line function | study
  svgo 4.1.0 | MIT | devDependency for the build step
kit sizes (dicebear/styles main, measured; pretty raw / minified raw / minified gzip, bytes):
  open-peeps 307,297 / 256,712 / 95,346 | jonna 395,808 / 179,763 / 17,696 | lorelei 182,037 / 124,503 / 37,458
  notionists 304,465 / 216,639 / 63,525 | micah 92,521 / 39,768 / 7,527 | skyline 33,067 / 14,757 / 2,055
  Fluent Flat tool SVGs: 984-3,198 B raw, 540-1,376 B gzip each
when to split into a family package: a CC BY kit is wanted (credits gate apart from MIT/CC0); art data passes ~1 MB unpacked in the tarball; or the external seam gains params schemas and settings dials
rule to add: src/kit/ is part of every kit generator's output, so it is frozen like svg.ts and palette.ts (AGENTS.md)
not checked: whether importHostPackage resolves package subpaths; zod 4 import of the DiceBear JSON Schema; people-kit size after SVGO and precision cuts
```
