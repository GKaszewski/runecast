# Runecast Creator — Design

## Intent

A public website where **mod authors** (e.g. a friend making "Golden Adventure") create Runecast add-on files
for their own mod without hand-writing JSON. Since commit `4341d1c`, Runecast reads
`data/runecast/enchant_recipes/*.json` and `data/runecast/fortune_ores/*.json` from every loaded mod
(ADR 0002, ADR 0003, `docs/adding-enchantments.md` → "From another mod"). The creator turns that into a
friendly form with live validation and produces a zip the modder drops into their mod's resources.

Success: a modder with no knowledge of Runecast's JSON makes their tools enchantable (and optionally adds a
new enchantment and Fortune ores), downloads a zip, and it loads in game with no skipped recipes and no
surprises.

## Goals

- Add recipes for the modder's items to **existing Runecast enchantments**, with Runecast's own recipes shown
  for reference (so costs can be matched) and its `max_level` enforced.
- Create **new enchantments**: name, max level, effects built from the existing attributes and formula shapes,
  each with a per-level preview of what it does.
- Edit a **Fortune ore list** for the modder's ores.
- **Live validation** mirroring what Runecast does at load, plus ritual rules it enforces at runtime.
- **Download** a zip with the correct folder layout; **Import** JSON files or a previous zip to keep editing;
  **autosave** the current project in the browser.
- Minecraft "inventory GUI" look (style A from brainstorming): grey bevelled panels, slot grid for items,
  pixel font.

## Non-goals

- Editing Runecast's own enchantments or recipes (the output is always add-on files for another mod).
- Custom (Java) effects such as `runecast:underwater_mining_boost`; only generic attribute effects are offered.
- Accounts, server storage, share links, multiple saved projects. One project per browser.
- Localisation. Desktop-first; usable on mobile is nice but not required.

## Anti-goals (failure even if it "works")

- Output that the creator says is valid but Runecast skips or treats differently at load.
- Shipping any Mojang asset: textures, the Minecraft font, sounds. Item icons are original pixel art.
- Anything that needs a running backend or paid hosting.

## Constraints

- Stack: **Bun** (package manager + scripts), **Vite**, **React**, **TypeScript**, **shadcn/ui**, **Tailwind**.
- Lives in the Runecast repo under `creator/`. Static build, deployed to **GitHub Pages** from the existing CI
  (`.github/workflows/ci.yml`) **only on release tags** (`v*`), so the site always matches the latest
  released Runecast jar, never unreleased `master` (decided by the owner). The header shows
  "for Runecast vX.Y.Z", taken from `mod_version` in `gradle.properties` at build time. Served under the repo path (`/runecast/`).
  The repo owner must set Pages → Source to "GitHub Actions" once (manual step, note it in the README).
- Fonts are self-hosted (no Google Fonts CDN on a public site): **Silkscreen** (OFL) for headings, labels,
  buttons; **Pixelify Sans** (OFL) for body text and help paragraphs. Licences included.
- Output must match Runecast's file format exactly (see "File formats").

## Approaches considered

1. **Static site, Runecast data baked in at build time — chosen.** A build script reads Runecast's own
   `src/main/resources/data/runecast/**` so enchantments, max levels and reference recipes always match the mod.
   Vanilla ids are dumped from the game by the game test. Validation is re-implemented in TypeScript; shared
   fixture files are checked by both the Java tests and the TS tests to stop the rules drifting.
   Trade-off: rules exist in two languages, held together by the shared fixtures.
2. Bun server running Runecast's Java validation. One copy of the rules, but needs always-on paid hosting
   for a job the browser can do. Rejected.
3. Compile the Java rules to JS (TeaVM). One copy of the rules and still static, but a heavy, fragile build
   step for ~50 lines of checks. Rejected.

## Decided design

### Data sources (build time)

- **Runecast enchantments**: a Bun script reads every file in `src/main/resources/data/runecast/enchant_recipes/`
  and `fortune_ores/` and emits a typed module (e.g. `creator/src/generated/runecast-data.json`) used by the
  app: id, display name, max level, effects, recipes; vanilla Fortune ores. Runs as part of `bun run build`
  and `bun run dev`; not committed (generated).
- **Vanilla ids**: the game test (`runGameTest`) writes every registered item id (`ItemRegistry`) and block id
  (`BlockRegistry`) in the `minecraft` namespace to `creator/src/generated/vanilla-ids.json`. This file **is
  committed** (the site build must not need Minecraft). CI fails if, after `runGameTest`, the file differs
  from the committed one (`git diff --exit-code`). Pass the output path to the game-test server the same way
  `runecast.gametest.report` is passed.
- **Item variants (meta)**: a small hand-written table in the creator for `minecraft:dye`
  (ink sac 0, cocoa 3, lapis 4, bone meal 15, …), matching `docs/adding-enchantments.md`.

### Screens

```
┌ Runecast Creator ───────────────── [Import] [Download .zip] ┐
│ Mod id: [modernstructures]                                  │
├──────────────┬──────────────────────────────────────────────┤
│ ADD-ONS      │  Fortune  (Runecast · max II)                │
│ ▸ Fortune    │  I : [⛏ silver_pickaxe] ← [lapis 8][gold 4]  │
│ ▸ Sharpness  │  II: [⛏ silver_pickaxe] ← [ ][ ][ ]   ⚠ empty│
│ NEW          │                                              │
│ ▸ Edge       │  ✔ 1 recipe ok   ⚠ level II has no recipe    │
│ FORTUNE ORES │                                              │
│ ▸ tin_ore    │                                              │
└──────────────┴──────────────────────────────────────────────┘
```

- **Header**: mod id (required, `[a-z0-9_]+`), Import, Download .zip (disabled while there are errors).
- **Sidebar**: three sections — *Add-ons* (one entry per existing Runecast enchantment the modder extends),
  *New enchantments*, *Fortune ores*. "+" buttons to add.
- **Add-on editor**: picks a Runecast enchantment; shows its max level and a collapsible "Runecast's recipes"
  reference (read-only, same slot style). The modder adds recipe rows: from→to level, target item ids,
  ingredient slots (id, optional meta, count). One recipe row may list several targets, like Runecast's files.
- **New enchantment editor**: display name, id (defaults to `<modid>:<snake_name>`, must not equal an existing
  Runecast id), max level (1–10; levels above V show as digits in game, mention it), effects list, recipe rows
  as above.
- **Effect editor**: attribute dropdown with a one-line explanation and the slot it reads from; formula shape
  with its parameters; a per-level preview table for 1..max level showing the resulting value in plain words.
- **Fortune ores editor**: list of block ids with the dupe warning from ADR 0003 always visible.
- **Validation panel** per editor plus a global count in the header; clicking an issue focuses the field.

### Attributes and formulas (must match Runecast)

| Attribute | Reads from | Meaning of value |
|---|---|---|
| `attack_damage` | held item | bonus damage, rounded to whole hit points |
| `knockback_bonus` | held item | extra push on a landed hit |
| `mining_speed` | held item + worn armour | speed multiplier |
| `fall_damage_reduction` | boots | fraction of fall distance that remains |
| `durability_skip_chance` | the item itself | chance durability loss happens |
| `loot_bonus` | held item | extra drop rolls, listed ores only |
| `reach_distance` | held item (client) | extra blocks of reach |

| Shape | Params | Value at level L |
|---|---|---|
| `additive_flat` | `per_level` | `per_level × L` |
| `additive_multiplier` | `per_level` | `1 + per_level × L` |
| `reductive` | `per_level`, `cap` | `max(1 − per_level × L, 1 − cap)` |
| `inverse_chance` | `denominator` | `1 / (L + denominator)` |

Source of truth: `effect/Formula.java`, `CONTEXT.md`, `docs/adding-enchantments.md`. Each attribute has a
sensible default shape (as used by Runecast's own files); other shapes remain selectable.

### Validation

**Errors** (block download):
- Mod id missing or not `[a-z0-9_]+`; malformed item/block ids (not `namespace:path`, lowercase).
- `to_level ≤ from_level`, or `to_level` above the enchantment's max level (Runecast skips these at load).
- Recipe with no targets or no ingredients; count < 1; `from_level` < 0.
- An item used as a target anywhere (Runecast's recipes or the project) also used as an ingredient anywhere
  (ADR 0001 — it would cancel rituals).
- New enchantment id equal to an existing Runecast enchantment id, or duplicate within the project.
- New enchantment without effects is allowed but warned (it can be applied but does nothing).

**Warnings**:
- A level between 1 and max that no recipe reaches for some target (the chain has a gap).
- Same target + `from_level` as a Runecast recipe. Runecast picks the first recipe (load order, Runecast's first)
  whose ingredients are all on the ground (`RitualDetector.findMatch`), so which one fires depends on what the
  player drops; when both ingredient sets are present, Runecast's wins. Word the warning that way.
- `minecraft:` id not in `vanilla-ids.json`; Fortune ore already in Runecast's vanilla list.
- Effect whose attribute can't apply to the chosen targets is **not** detected (item types are unknown for
  modded ids); the effect editor's "reads from" line is the guidance.

### File formats (output)

Zip root is `data/runecast/`, so the modder unzips it into `src/main/resources/`.

- `data/runecast/enchant_recipes/<modid>_<enchant_path>.json`, one per extended or new enchantment.
  - Add-on: `{"enchantment", "recipes"}` only.
  - New enchantment: `{"display_name", "enchantment", "max_level", "effects", "recipes"}`.
- `data/runecast/fortune_ores/<modid>.json`: `{"blocks": [...]}` (omitted when empty).
- Recipe objects exactly as Runecast reads them: `from_level`, `to_level`, `targets`, `ingredients`
  (`item`, optional `meta`, `count`). Pretty-printed, 2-space indent, stable key order.
- The zip also contains a short `README.txt` telling the modder where to unzip it.

### Import, autosave

- Import accepts `.json` files and `.zip` files in that layout; files are classified by their folder (or, for
  loose JSON, by content: `blocks` → ores, `effects`/`max_level` → new enchantment, otherwise add-on).
  Mod id is inferred from file name prefixes where possible.
- A file for an existing Runecast enchantment that also carries `max_level`, `display_name` or `effects` is
  imported as an add-on: the extra fields are dropped with a warning saying Runecast ignores them (it keeps
  the first definition). *(Builder-check call.)*
- Imported data replaces the current project after a confirm dialog.
- The project autosaves to `localStorage` on every change; "New project" clears it after a confirm.

### Shared fixtures (Java ↔ TS contract)

`creator/fixtures/<case>/` each holds add-on files plus `expected.json` listing the recipes Runecast keeps
(`enchantment`, `from_level`, `to_level`, `targets`) when those files load after Runecast's own.
- A Java unit test runs every case through `RecipeRegistry.loadAll` (Runecast's files first) and compares.
- A Bun test runs the creator's validator on the same cases: every recipe it reports as an error must be
  absent from `expected.json`, every other recipe present.
Cases at least: valid add-on, above max level, non-increasing level, conflicting max level/effects in an add-on
(first wins), new enchantment.

### Visual style

Style A: background and panels `#c6c6c6` with 3px bevels (light `#fff` top-left, `#555` bottom-right, 2px
black outline); slots `#8b8b8b` with inset bevel; stack counts bottom-right in white with dark shadow;
buttons bevelled grey. shadcn components restyled via Tailwind theme to this look (no rounded corners).
Item icons: original pixel icons per guessed category from the id's path (`_sword`, `_pickaxe`, `_axe`,
`_shovel`, `_hoe`, `_helmet`/`_chestplate`/`_leggings`/`_boots`, `ingot`, `dust`, `ore`, fallback generic),
drawn as small SVG or CSS pixel art. Item names shown are derived from the id (`silver_pickaxe` → "Silver
Pickaxe").

### CI

Extend `.github/workflows/ci.yml`:
- `build` job additionally: after `runGameTest`, `git diff --exit-code creator/src/generated/vanilla-ids.json`.
- New `creator` job on every run: setup Bun, `bun install --frozen-lockfile`, `bun test`, `bun run build`.
- On `v*` tags only (alongside the existing `release` job, after `build` passes): upload the Pages artifact
  and deploy with `actions/deploy-pages` (permissions `pages: write`, `id-token: write`). No site exists until
  the first release tag is pushed.

## Left to the builder

- Component breakdown, state management (plain React state/reducer is fine), routing (likely none).
- Exact icon art, spacing, and how shadcn primitives are restyled.
- Zip library choice (small, browser-friendly, e.g. `fflate`).
- Fixture file layout details beyond the contract above.
- Copy/wording of help text and validation messages (short, friendly, no jargon).
