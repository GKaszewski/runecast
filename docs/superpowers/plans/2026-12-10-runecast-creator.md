# Runecast Creator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static website (`creator/`) where mod authors build Runecast add-on files (recipes for existing enchantments, new enchantments, Fortune ores) with live validation, and download them as a zip.

**Architecture:** Pure TypeScript domain (`creator/src/domain/`: types, serialize, formulas, validate, import, storage) tested with `bun test`; a React + shadcn UI on top styled as a Minecraft inventory GUI. Runecast's own data is baked in at build time from `src/main/resources/data/runecast/**`; vanilla ids come from a file the game test writes. Shared fixtures in `creator/fixtures/` are checked by both a Java test and a Bun test. Deployed to GitHub Pages on `v*` tags.

**Tech Stack:** Bun 1.4, Vite, React, TypeScript, Tailwind v4, shadcn/ui, fflate, @fontsource/silkscreen, @fontsource/pixelify-sans. Java 17 / JUnit for the Java side.

**Spec:** `docs/superpowers/specs/2026-12-10-runecast-creator-design.md`

## Global Constraints

- Static site only; no backend. Vite `base: '/runecast/'`.
- Deploy to GitHub Pages **only on `v*` tags**; header shows `for Runecast v<mod_version>` from `gradle.properties`.
- Fonts self-hosted: Silkscreen (headings, labels, buttons), Pixelify Sans (body). No Google Fonts CDN.
- No Mojang assets (textures, font, sounds). Icons are original pixel art.
- Output paths: `data/runecast/enchant_recipes/<modid>_<enchant_path>.json`, `data/runecast/fortune_ores/<modid>.json`, plus `README.txt`; JSON pretty-printed, 2-space indent, stable key order as in the spec.
- Mod id `^[a-z0-9_]+$`; item/block ids `^[a-z0-9_]+:[a-z0-9_/.]+$`.
- New enchantment max level 1–10; id must not equal a Runecast enchantment id.
- Style A: panels `#c6c6c6`, bevel light `#fff` / dark `#555`, 2px black outline, slots `#8b8b8b` inset bevel, no rounded corners.
- Commit messages: extremely concise, no Co-Authored line.

## Review Focus

1. Pasted ids with surrounding spaces or capitals (`" Modernstructures:Silver_Pickaxe "`) → trimmed on input, capitals reported as an error, never silently written to output. Test in Task 6.
2. A modder target that is a Runecast ingredient (e.g. `minecraft:diamond` as target) → error, because it cancels Runecast's own rituals. Test in Task 6.
3. Corrupt or old-shape `localStorage` → app starts with an empty project, no crash. Test in Task 5.
4. Import of files with mixed mod-id prefixes → mod id from the first file, warning listing the others. Test in Task 5.
5. Empty or NaN number fields (cleared count / level inputs) → validation error on that field, download blocked; never `null`/`NaN` in JSON. Test in Task 6.

---

## File Structure

```
creator/
  package.json, bun.lock, vite.config.ts, tsconfig*.json, components.json, index.html
  scripts/gen-runecast-data.ts      # reads repo data + gradle.properties -> src/generated/runecast-data.json
  fixtures/<case>/*.json + expected.json
  src/generated/vanilla-ids.json    # committed, written by game test
  src/generated/runecast-data.json  # gitignored, generated
  src/domain/types.ts               # Project, Recipe, Effect, RunecastData, Issue ...
  src/domain/data.ts                # typed access to generated JSON
  src/domain/serialize.ts           # Project -> OutputFile[]; buildZip
  src/domain/formulas.ts            # evaluate, describe, ATTRIBUTES, SHAPES
  src/domain/import.ts              # files -> Project
  src/domain/storage.ts             # localStorage load/save
  src/domain/validate.ts            # Project -> Issue[]
  src/domain/*.test.ts, src/domain/fixtures.test.ts
  src/ui/...                        # React components
  src/styles/minecraft.css          # bevel/slot utilities, font faces
src/gametest/.../GameTestRunner.java  # + vanilla id dump
src/test/.../recipe/FixtureContractTest.java
.github/workflows/ci.yml
```

---

### Task 1: Vanilla id dump from the game test

**Files:**
- Modify: `src/gametest/java/dev/gabrielkaszewski/runecast/gametest/GameTestRunner.java` (near line 79, where the report is written)
- Modify: `build.gradle.kts` (`gametestServer` run: add property next to `runecast.gametest.report`)
- Create: `creator/src/generated/vanilla-ids.json` (committed output)
- Modify: `.github/workflows/ci.yml` (build job)

**Interfaces:**
- Produces: `creator/src/generated/vanilla-ids.json` = `{"items": string[], "blocks": string[]}`, each sorted, only ids starting with `minecraft:`.

- [ ] **Step 1:** In `GameTestRunner`, after scenarios run, if system property `runecast.gametest.vanillaIds` is set, write that JSON (Gson, pretty, 2-space) from `ItemRegistry.INSTANCE.getIds()` and `BlockRegistry.INSTANCE.getIds()` (`Identifier.toString()`), filtered to `minecraft:` and sorted. Failure to write → report line `FAIL vanilla id dump: <e>` so the run fails.
- [ ] **Step 2:** In `build.gradle.kts` `gametestServer`: `property("runecast.gametest.vanillaIds", file("creator/src/generated/vanilla-ids.json").absolutePath)`; ensure the parent dir exists in `runGametestServer`'s `doFirst`.
- [ ] **Step 3:** Run `JAVA_HOME=/usr/lib/jvm/java-27-openjdk ./gradlew runGameTest`. Expected: `RESULT PASS`; file exists; it contains `minecraft:diamond_pickaxe` in items and `minecraft:redstone_ore_lit` in blocks.
- [ ] **Step 4:** In `ci.yml` build job, add step after the gradle step: `git diff --exit-code creator/src/generated/vanilla-ids.json`.
- [ ] **Step 5:** Commit: `git add -A creator/src/generated/vanilla-ids.json build.gradle.kts src/gametest .github && git commit -m "gametest dumps vanilla ids for creator"`

### Task 2: Shared fixtures + Java contract test

**Files:**
- Create: `creator/fixtures/{valid-addon,above-max,non-increasing,addon-redefines,new-enchantment}/` each with input JSON file(s) and `expected.json`
- Create: `src/test/java/dev/gabrielkaszewski/runecast/recipe/FixtureContractTest.java`

**Interfaces:**
- Produces: fixture format. Inputs are Runecast-format files named as the creator would name them (`fixturemod_<path>.json`). `expected.json` = `{"kept": [{"enchantment": string, "from_level": int, "to_level": int, "targets": string[]}]}` listing **only the fixture's recipes** that Runecast keeps, in load order.

Cases (mod id `fixturemod`, target `fixturemod:silver_pickaxe` unless noted):

| Case | Input | Kept |
|---|---|---|
| valid-addon | `runecast:fortune` 0→1 | 0→1 |
| above-max | `runecast:fortune` 0→1, 2→3 | 0→1 |
| non-increasing | `runecast:sharpness` 0→1, 1→1, 2→1 (target `fixturemod:silver_sword`) | 0→1 |
| addon-redefines | `runecast:fortune` with `max_level: 9`, `display_name`, `effects`, recipes 0→1, 1→5 | 0→1 |
| new-enchantment | `fixturemod:edge`, max 2, one `attack_damage` effect, 0→1, 1→2, 2→3 (target `fixturemod:silver_sword`) | 0→1, 1→2 |

- [ ] **Step 1: Write the failing test** `FixtureContractTest.everyFixtureMatchesExpected()`: for each dir in `creator/fixtures/`, `RecipeRegistry.loadAll(runecastFiles)` to get `base = getAll().size()`, then `loadAll(runecastFiles + fixtureFiles)`; `kept = getAll().subList(base, size)` mapped to `(enchantment, from, to, targets)`; `assertEquals(expected, kept, dirName)`. Runecast files read from `src/main/resources/data/runecast/enchant_recipes/*.json` sorted by name (same order as `ModResources`); fixture files sorted by name, `expected.json` excluded.
- [ ] **Step 2:** Run `./gradlew test --tests '*FixtureContractTest'` before creating fixtures. Expected: FAIL (no fixtures dir / assertion).
- [ ] **Step 3:** Create the five fixture dirs per the table.
- [ ] **Step 4:** Run the test. Expected: PASS. (`loadAll` is package-private; the test lives in package `recipe`.)
- [ ] **Step 5:** Commit: `git add creator/fixtures src/test && git commit -m "shared recipe fixtures + java contract test"`

### Task 3: Scaffold creator app, theme, data generation

**Files:**
- Create: `creator/` via `bun create vite creator --template react-ts`, then Tailwind v4 (`@tailwindcss/vite`) and `bunx shadcn@latest init` (style default, no rounded: `--radius: 0`).
- Create: `creator/scripts/gen-runecast-data.ts`, `creator/src/domain/types.ts`, `creator/src/domain/data.ts`, `creator/src/styles/minecraft.css`, `creator/src/domain/data.test.ts`
- Modify: `creator/vite.config.ts` (`base: '/runecast/'`), `creator/package.json` scripts, `.gitignore` (`creator/src/generated/runecast-data.json`, `creator/node_modules`, `creator/dist`)

**Interfaces:**
- Produces (`types.ts`):
  ```ts
  export type Attribute = 'attack_damage'|'knockback_bonus'|'mining_speed'|'fall_damage_reduction'|'durability_skip_chance'|'loot_bonus'|'reach_distance';
  export type Shape = 'additive_flat'|'additive_multiplier'|'reductive'|'inverse_chance';
  export type Effect = { attribute: Attribute; shape: Shape; perLevel?: number; cap?: number; denominator?: number };
  export type Ingredient = { item: string; meta?: number; count: number };
  export type Recipe = { fromLevel: number; toLevel: number; targets: string[]; ingredients: Ingredient[] };
  export type Addon = { enchantment: string; recipes: Recipe[] };
  export type NewEnchantment = { enchantment: string; displayName: string; maxLevel: number; effects: Effect[]; recipes: Recipe[] };
  export type Project = { modId: string; addons: Addon[]; newEnchantments: NewEnchantment[]; fortuneOres: string[] };
  export type RunecastEnchantment = { enchantment: string; displayName: string; maxLevel: number; effects: (Effect | { custom: string })[]; recipes: Recipe[] };
  export type RunecastData = { version: string; enchantments: RunecastEnchantment[]; fortuneOres: string[] };
  export type VanillaIds = { items: string[]; blocks: string[] };
  export type Issue = { severity: 'error'|'warning'; message: string; path: string }; // path e.g. "addons.0.recipes.1.toLevel"
  export const emptyProject: Project;
  ```
- Produces (`data.ts`): `export const runecastData: RunecastData; export const vanillaIds: VanillaIds;`
- Produces script: `bun run gen` → writes `src/generated/runecast-data.json`; `dev` and `build` run `gen` first. Script exports `parseRunecastFiles(jsons: string[], gradleProperties: string): RunecastData` for testing.

- [ ] **Step 1: Write the failing test** `data.test.ts` → `parseRunecastFiles` on the repo's real files (read via `Bun.file`) returns `version === "1.0.0"` (from `mod_version`), contains `runecast:fortune` with `maxLevel 2` and `displayName "Fortune"`, recipes converted to camelCase (`fromLevel`), and `fortuneOres` contains `minecraft:redstone_ore_lit`.
- [ ] **Step 2:** `cd creator && bun test src/domain/data.test.ts` → FAIL (missing module).
- [ ] **Step 3:** Implement the script and `types.ts`/`data.ts`. Files read in name order; fortune ores merged from all files in `fortune_ores/`.
- [ ] **Step 4:** `bun test` → PASS.
- [ ] **Step 5:** `minecraft.css`: `@font-face` via `@fontsource/silkscreen` and `@fontsource/pixelify-sans` imports; utilities `.mc-panel`, `.mc-slot`, `.mc-button` (pressed state inverts bevel), `.mc-count`; Tailwind theme: `--font-heading: Silkscreen`, `--font-sans: 'Pixelify Sans'`, colours from Global Constraints. Placeholder `App` renders a `.mc-panel` header "Runecast Creator — for Runecast v{runecastData.version}".
- [ ] **Step 6:** `bun run build` → succeeds; `bun run dev` shows the header in the browser with both fonts loaded (no requests to fonts.googleapis.com in network tab).
- [ ] **Step 7:** Commit: `git add .gitignore creator && git commit -m "scaffold creator: vite/react/shadcn, mc theme, runecast data gen"`

### Task 4: Serialization, formulas

**Files:**
- Create: `creator/src/domain/serialize.ts`, `creator/src/domain/formulas.ts`, tests `serialize.test.ts`, `formulas.test.ts`

**Interfaces:**
- Consumes: types from Task 3.
- Produces:
  - `type OutputFile = { path: string; content: string }`
  - `toFiles(project: Project): OutputFile[]` — one file per addon and new enchantment, plus ores file if non-empty, plus `README.txt` only when at least one other file exists (empty project → `[]`).
  - `buildZip(files: OutputFile[]): Uint8Array` (fflate `zipSync`).
  - `fileNameFor(modId: string, enchantmentId: string): string` → `data/runecast/enchant_recipes/<modId>_<path after ':'>.json`
  - `ATTRIBUTES: Record<Attribute, { label: string; readsFrom: string; defaultEffect: Effect; describe(value: number): string }>` (readsFrom/defaults per spec table and Runecast's files: attack_damage flat 0.5, knockback flat 0.5, mining_speed multiplier 0.3, fall reductive 0.2 cap 0.8, durability inverse_chance 1, loot flat 1, reach flat 1)
  - `evaluate(effect: Effect, level: number): number` — exactly `Formula.java`.
  - `previewRows(effect: Effect, maxLevel: number): { level: number; text: string }[]`

- [ ] **Step 1: Write failing tests**
  - `serialize.test.ts`: addon `runecast:fortune` for modId `modernstructures` → path `data/runecast/enchant_recipes/modernstructures_fortune.json`, content `JSON.parse` deep-equals `{enchantment, recipes:[{from_level,to_level,targets,ingredients:[{item,meta,count}]}]}` with key order `enchantment, recipes` (compare `Object.keys`), `meta` omitted when undefined; new enchantment key order `display_name, enchantment, max_level, effects, recipes`, effect keys `attribute, shape, per_level[, cap]` / `denominator`; content ends with `\n` and uses 2-space indent; empty project → `[]`; ores empty → no ores file; `buildZip` output unzips (fflate `unzipSync`) to the same paths.
  - `formulas.test.ts`: `evaluate` = 2.5 for multiplier 0.3 L5; reductive 0.2 cap 0.8 → L4 = 0.2 (and L5 still 0.2); inverse_chance denom 1 → L3 = 0.25; flat 1 → L2 = 2. `previewRows` length = maxLevel.
- [ ] **Step 2:** `bun test` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `bun test` → PASS.
- [ ] **Step 5:** Commit: `git add creator/src/domain && git commit -m "creator: serialize, zip, formulas"`

### Task 5: Import and autosave

**Files:**
- Create: `creator/src/domain/import.ts`, `creator/src/domain/storage.ts`, tests `import.test.ts`, `storage.test.ts`

**Interfaces:**
- Consumes: `toFiles`, `buildZip` (Task 4), `runecastData`.
- Produces:
  - `importFiles(files: { name: string; data: Uint8Array | string }[], data: RunecastData): { project: Project; warnings: string[] }` — `.zip` entries expanded (fflate `unzipSync`); classified by folder (`fortune_ores/` → ores, `enchant_recipes/` → enchant) or, for loose JSON, by content (`blocks` → ores; else enchant). An enchant file whose `enchantment` is a Runecast id → `Addon` (drop `max_level`/`display_name`/`effects` with warning `"<file>: Runecast keeps its own max level, name and effects for <id>; those fields were ignored"`); otherwise → `NewEnchantment`. modId = prefix before first `_` of the first file's name; differing prefixes → one warning listing them. Unparseable JSON → warning, file skipped.
  - `STORAGE_KEY = 'runecast-creator/project/v1'`; `loadProject(storage: Storage): Project | null`; `saveProject(storage: Storage, p: Project): void`.

- [ ] **Step 1: Write failing tests**
  - Round trip: `importFiles` of `buildZip(toFiles(p))` deep-equals `p` for a project with one addon, one new enchantment, two ores.
  - Each `creator/fixtures/*` case imports without throwing; `addon-redefines` yields an `Addon` and one warning.
  - Review Focus 4: files `a_fortune.json`, `b_sharpness.json` → `modId 'a'`, one warning mentioning `b`.
  - Broken JSON file → skipped with warning, others imported.
  - Review Focus 3: `loadProject` returns `null` for missing key, `"{not json"`, and `{"foo":1}` (shape check: `modId` string and three arrays); round-trips a valid project. Use a `Map`-backed fake `Storage`.
- [ ] **Step 2:** `bun test` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `bun test` → PASS.
- [ ] **Step 5:** Commit: `git add creator/src/domain && git commit -m "creator: import + autosave"`

### Task 6: Validator + fixture contract (TS side)

**Files:**
- Create: `creator/src/domain/validate.ts`, `creator/src/domain/validate.test.ts`, `creator/src/domain/fixtures.test.ts`

**Interfaces:**
- Consumes: types, `runecastData`, `vanillaIds`, `importFiles` (Task 5).
- Produces: `validate(project: Project, data: RunecastData, vanilla: VanillaIds): Issue[]`; `normalizeId(raw: string): string` (trim only; UI calls it on input).

Rules (from the spec's Validation section; path in brackets):
- Errors: mod id empty or not `^[a-z0-9_]+$` [`modId`]; malformed target/ingredient/ore id [`…targets.i` / `…ingredients.i.item` / `fortuneOres.i`]; `toLevel <= fromLevel`; `toLevel > maxLevel` (Runecast max for addons, own for new); `fromLevel < 0`; any non-integer/NaN level, count, meta; `count < 1`; no targets; no ingredients; new enchantment id equal to a Runecast id or duplicate in project, or malformed; new `maxLevel` outside 1–10; addon for an unknown Runecast enchantment; any item that is a target anywhere (Runecast + project) and an ingredient anywhere [on the ingredient, message names the recipe that targets it].
- Warnings: new enchantment without effects; level gap per target (some level in 1..max not reached by any recipe for that target in this project); same target + `fromLevel` as a Runecast recipe — message: `"Runecast also has a recipe for this item at this level. Whichever recipe's ingredients are all on the ground fires; if both are, Runecast's wins."`; `minecraft:` id missing from `vanilla.items` (targets/ingredients) or `vanilla.blocks` (ores); ore already in `data.fortuneOres`. (The ADR 0003 dupe rule is static text in the ores editor, not an issue.)

- [ ] **Step 1: Write failing tests** (`validate.test.ts`), one per rule above, asserting `{severity, path}` of the produced issue; plus:
  - Review Focus 1: `normalizeId(" modernstructures:silver_pickaxe ")` → trimmed; `"Modernstructures:Silver_Pickaxe"` → error on that path.
  - Review Focus 2: target `minecraft:diamond` → error (diamond is a Runecast ingredient).
  - Review Focus 5: `count: NaN` and `toLevel: NaN` → errors on those paths.
  - Valid project (one addon fortune 0→1 `modernstructures:silver_pickaxe` with lapis meta 4 ×8, gold ×4) → no errors.
- [ ] **Step 2:** Write `fixtures.test.ts`: for each `creator/fixtures/<case>`, `importFiles` the inputs, `validate`; a recipe has an error iff its path has an error-severity issue; assert the set of non-error recipes `(enchantment, fromLevel, toLevel, targets)` equals `expected.json.kept`.
- [ ] **Step 3:** `bun test` → FAIL.
- [ ] **Step 4:** Implement.
- [ ] **Step 5:** `bun test` → PASS (all files).
- [ ] **Step 6:** Commit: `git add creator/src/domain && git commit -m "creator: validator + fixture contract"`

### Task 7: UI — shell, add-on editor, download

**Files:**
- Create: `creator/src/ui/App.tsx` (replace placeholder), `creator/src/ui/useProject.ts`, `creator/src/ui/Header.tsx`, `creator/src/ui/Sidebar.tsx`, `creator/src/ui/RecipeRow.tsx`, `creator/src/ui/ItemSlot.tsx`, `creator/src/ui/ItemIcon.tsx`, `creator/src/ui/AddonEditor.tsx`, `creator/src/ui/IssueList.tsx`
- shadcn components: `button`, `input`, `select`, `dialog`, `label`, `command` + `popover` (id autocomplete)

**Interfaces:**
- Consumes: everything in `src/domain/`.
- Produces: `useProject(): { project: Project; update(fn: (p: Project) => Project): void; issues: Issue[]; replace(p: Project): void; reset(): void }` — `useReducer`-style state, autosaves with `saveProject(localStorage, …)` on change, initial state `loadProject(localStorage) ?? emptyProject`, `issues = validate(...)` memoised. `type Selection = { kind: 'addon' | 'new' | 'ores'; index: number }`.
  - `ItemIcon({ id }: { id: string })` → original SVG pixel icon by path suffix (`_sword`, `_pickaxe`, `_axe`, `_shovel`, `_hoe`, armour pieces, `ingot`, `dust`, `ore`, `gem`/`diamond`, fallback).
  - `displayNameOf(id: string): string` in `ItemIcon.tsx` (`silver_pickaxe` → `Silver Pickaxe`).

- [ ] **Step 1:** Layout per the spec sketch: header (mod id input, issue count, Import, Download .zip — disabled when any error or `toFiles` is empty), sidebar sections with "+" (Add-on opens a select of Runecast enchantments not yet added), editor area.
- [ ] **Step 2:** `AddonEditor`: Runecast max level, collapsible read-only "Runecast's recipes" (same `RecipeRow` in read-only mode), editable recipe rows: from/to level selects (0..max), targets (chips + autocomplete input), ingredient slots (id autocomplete from `vanillaIds.items` + free text, optional meta select for `minecraft:dye` with the named variants, count). Inputs pass through `normalizeId`.
- [ ] **Step 3:** `IssueList` under the editor shows issues whose `path` starts with the editor's prefix; clicking focuses the element with `data-path={path}`.
- [ ] **Step 4:** Download: `buildZip(toFiles(project))` → Blob → `<modId>-runecast.zip`.
- [ ] **Step 5:** Verify: `bun run build` passes typecheck; in `bun run dev`, create addon Fortune 0→1 for `modernstructures:silver_pickaxe` with lapis ×8 + gold ×4 → no errors, zip downloads, its JSON matches `creator/fixtures/valid-addon` shape; set to-level 3 → error shown and Download disabled; reload page → project restored.
- [ ] **Step 6:** Commit: `git add creator && git commit -m "creator ui: shell, addon editor, download"`

### Task 8: UI — new enchantments, effects, ores, import

**Files:**
- Create: `creator/src/ui/NewEnchantmentEditor.tsx`, `creator/src/ui/EffectEditor.tsx`, `creator/src/ui/OresEditor.tsx`, `creator/src/ui/ImportButton.tsx`, `creator/src/ui/ConfirmDialog.tsx`

**Interfaces:**
- Consumes: `useProject`, `ATTRIBUTES`, `previewRows`, `importFiles`, `RecipeRow`, `ItemSlot`, `IssueList` (Task 7).

- [ ] **Step 1:** `NewEnchantmentEditor`: display name (id auto-derived `<modId>:<snake_case(name)>` until the user edits id), max level 1–10 (note "levels above V show as numbers in game"), effects list, recipe rows (to-level range 1..maxLevel).
- [ ] **Step 2:** `EffectEditor`: attribute select showing `label` + `readsFrom`; choosing an attribute applies its `defaultEffect`; shape select; parameter inputs per shape; preview table from `previewRows`.
- [ ] **Step 3:** `OresEditor`: list of block ids with autocomplete from `vanillaIds.blocks` + free text; ADR 0003 dupe warning always visible ("Only list ores whose drop can't be placed back as the same block, or Fortune duplicates items.").
- [ ] **Step 4:** Import (accepts `.json,.zip`, multiple) → `ConfirmDialog` "Replace your current project?" → `replace(project)`; show `warnings` in a dismissible panel. "New project" → confirm → `reset()`.
- [ ] **Step 5:** Verify in `bun run dev`: build `modernstructures:edge` (max 2, attack_damage flat 1.0 → preview "Lv1 +1 damage, Lv2 +2 damage"); add ore `modernstructures:tin_ore`; download; import that zip into a fresh browser profile/cleared storage → identical project; import `creator/fixtures/addon-redefines/*.json` → warning shown.
- [ ] **Step 6:** Commit: `git add creator && git commit -m "creator ui: new enchantments, effects, ores, import"`

### Task 9: CI and Pages deploy, docs

**Files:**
- Modify: `.github/workflows/ci.yml`, `README.md`, `docs/adding-enchantments.md` ("From another mod": link to the creator)

**Interfaces:**
- Consumes: `bun test`, `bun run build` (creator), `creator/dist`.

- [ ] **Step 1:** Add job `creator` (every run): `actions/checkout@v7`, `oven-sh/setup-bun` (latest major; check with `gh api repos/oven-sh/setup-bun/releases/latest`), `working-directory: creator`: `bun install --frozen-lockfile`, `bun test`, `bun run build`; on tags `actions/upload-pages-artifact` (latest major) with `path: creator/dist`.
- [ ] **Step 2:** Add job `pages` with `if: startsWith(github.ref, 'refs/tags/v')`, `needs: [build, creator]`, `permissions: { pages: write, id-token: write }`, `environment: github-pages`, `actions/deploy-pages` (latest major).
- [ ] **Step 3:** README: section "Runecast Creator" with the Pages URL `https://gkaszewski.github.io/runecast/` and the one-time step "Settings → Pages → Source: GitHub Actions". Link it from `docs/adding-enchantments.md`.
- [ ] **Step 4:** Validate YAML (`python3 -c "import yaml,sys;yaml.safe_load(open('.github/workflows/ci.yml'))"`); commit `git add .github README.md docs && git commit -m "ci: creator tests + pages deploy on tags"`; push; `gh run watch` → `build` and `creator` green, `pages` skipped (no tag).
