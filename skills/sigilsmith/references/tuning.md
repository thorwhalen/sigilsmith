# Tuning

Params resolve through five layers, lowest first: `generator` defaults → `preset:<name>` (by item type) → `project` (`generators.<ref>.params` / `.inputs`) → `rule:<n>` (the matching rule's `params.<ref>` / `inputs`) → `user` (end-user settings, only for keys listed in `userSettings.params.<ref>`). `explain` shows the winning layer and what it shadowed for every param.

- List a generator's params: `npx sigilsmith catalog --ref grid@1 --json` (`results[0].params`). Invalid params fail `check` with `SGS0302`.
- Inputs decide what the image *means*: `["$key"]` (default for hash generators) never changes on rename; `["title"]` follows the title; `["$label", "$key"]` (initials) changes letters on rename but keeps the colour. Long text: `{ "field": "lyrics", "maxChars": 2000 }`.
- After each change: `npx sigilsmith preview --generators <ref>` and look at the PNG, then `npx sigilsmith build`.
- Colour-blind viewers: `grid@1`, `rings@1` and `shapes@1` take `params.palette: { scheme: "cvd" }`. The default colours (`v1`) share one lightness and differ only by hue, so under deuteranopia many keys look alike; `cvd` also varies lightness by hash over three levels. Output with the default is frozen and does not change. `preview` reports, per generator, how many pairs stay near-identical under simulated deuteranopia and protanopia (`metrics.<ref>.cvd`): compare the two schemes there.
