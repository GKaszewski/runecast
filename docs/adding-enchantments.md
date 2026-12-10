# Adding Recipes and Enchantments

Everything about an enchantment — its name, its effect and every level's recipe — lives in one JSON file in
`src/main/resources/data/runecast/enchant_recipes/`. Files are picked up automatically at startup and appear
in the AlwaysMoreItems **Runecast Ritual** pages. Field reference: [CONTEXT.md](../CONTEXT.md).

| You want to… | Java needed? |
|---|---|
| Change costs or targets of an existing level | No |
| Add a level to an existing enchantment | No |
| Add an enchantment using an existing attribute | No |
| Add a new kind of effect (new attribute or custom effect) | Yes |

After any change, run:

```sh
./gradlew runGameTest
```

It fails with `unknown ids [...]` if any target or ingredient id doesn't exist, and checks the ritual and effect
rules still hold. Then try the recipe in `./gradlew runClient`.

## Rules every recipe must follow

- **Levels chain by `from_level`.** A recipe fires only when the target's current level equals `from_level`;
  `0` means unenchanted. `to_level` may skip levels.
- **`max_level` is enforced.** A recipe whose `to_level` is above the file's `max_level`, or not above its own
  `from_level`, is skipped at startup with an error in the log. Without `max_level`, only the ordering is checked.
- **Ingredients must never be targets.** If an item appears in any recipe's `targets` (in any file), dropping it
  near a ritual counts as a second target and cancels the ritual (ADR 0001). Keep tools, weapons and armour as
  targets only.
- **Two recipes with the same target and `from_level`** — the first one whose ingredients are all present wins,
  in file-load order. Avoid overlaps.
- Surplus ingredients stay on the ground; only the listed counts are consumed.

## Item ids

Ids are StationAPI's names for vanilla items: `minecraft:` + the item's name in snake_case, with tiers spelled
`wooden`, `stone`, `iron`, `golden`, `diamond`, `leather`, `chainmail` — e.g. `minecraft:golden_pickaxe`,
`minecraft:clay_ball`, `minecraft:glowstone_dust`, `minecraft:slime_ball`. If you guess wrong, the game test
names the bad id. Look at the existing files for more examples.

Some items share one id and differ by **metadata**. Add `"meta"` to require one variant; without it, any variant
counts:

| Item | id | meta |
|---|---|---|
| Ink sac | `minecraft:dye` | 0 |
| Cocoa beans | `minecraft:dye` | 3 |
| Lapis lazuli | `minecraft:dye` | 4 |
| Bone meal | `minecraft:dye` | 15 |

```json
{"item": "minecraft:dye", "meta": 4, "count": 3}
```

## Add a level

Append a recipe whose `from_level` is the current top level. Example: Knockback III in `knockback.json`:

```json
{
  "from_level": 2,
  "to_level": 3,
  "targets": ["minecraft:diamond_sword"],
  "ingredients": [
    {"item": "minecraft:slime_ball", "count": 12},
    {"item": "minecraft:diamond", "count": 2}
  ]
}
```

Bump `max_level` to match, or the new recipe is skipped. Check the effect still makes sense at the new level (see formulas below).

## Add an enchantment with an existing attribute

Create `<name>.json`. Each attribute is read from a specific slot (see the table below), so pick one whose
hook fits your target items. Example: a cheap extra-damage sword enchantment:

```json
{
  "display_name": "Edge",
  "enchantment": "runecast:edge",
  "max_level": 2,
  "effects": [
    {"attribute": "attack_damage", "shape": "additive_flat", "per_level": 1.0}
  ],
  "recipes": [
    {
      "from_level": 0, "to_level": 1,
      "targets": ["minecraft:stone_sword", "minecraft:iron_sword"],
      "ingredients": [{"item": "minecraft:cobblestone", "count": 8}]
    },
    {
      "from_level": 1, "to_level": 2,
      "targets": ["minecraft:iron_sword"],
      "ingredients": [{"item": "minecraft:iron_ingot", "count": 4}]
    }
  ]
}
```

`display_name` is what the tooltip and AMI page show (falls back to the id). Without `effects`, the
enchantment can be applied but does nothing.

### Attributes

| Attribute | Applies to | Read from |
|---|---|---|
| `attack_damage` | melee damage | held item |
| `knockback_bonus` | push on a landed hit | held item |
| `mining_speed` | block breaking speed | held item and worn armour |
| `fall_damage_reduction` | fall distance | boots |
| `durability_skip_chance` | durability loss | the item itself |
| `loot_bonus` | extra drop rolls, ores only (ADR 0003) | held item |
| `reach_distance` | reach (client side) | held item |

An attribute only works on items that slot reads: `fall_damage_reduction` on a sword does nothing.
A misspelled attribute is silently ignored — check the effect in game.

### Formula shapes

| Shape | Parameters | Value at level L | Used as |
|---|---|---|---|
| `additive_flat` | `per_level` | `per_level × L` | bonus added (rounded for damage, knockback, drop rolls) |
| `additive_multiplier` | `per_level` | `1 + per_level × L` | multiplier |
| `reductive` | `per_level`, `cap` | `max(1 − per_level × L, 1 − cap)` | fraction that remains |
| `inverse_chance` | `denominator` | `1 / (L + denominator)` | chance the durability loss happens |

An unknown shape fails loading with `Unknown formula shape`.

## From another mod

Runecast reads `data/runecast/enchant_recipes/` and `data/runecast/fortune_ores/` from **every** loaded mod,
so another mod makes its items enchantable by shipping JSON in its own jar. No dependency on Runecast's code
is needed; without Runecast installed the files are ignored.

The easiest way is the **[Runecast Creator](https://gkaszewski.github.io/runecast/)** website: it writes these
files for you and checks them. The rest of this section explains the files by hand.

**Make your items enchantable** — add a file naming an existing enchantment, with only `enchantment` and
`recipes`. Prefix the file name with your mod id so it can't clash. E.g.
`data/runecast/enchant_recipes/yourmod_fortune.json`:

```json
{
  "enchantment": "runecast:fortune",
  "recipes": [
    {
      "from_level": 0, "to_level": 1,
      "targets": ["yourmod:silver_pickaxe"],
      "ingredients": [{"item": "minecraft:dye", "meta": 4, "count": 8}, {"item": "minecraft:gold_ingot", "count": 4}]
    }
  ]
}
```

The effects, display name and `max_level` stay Runecast's: an add-on recipe above `max_level` is skipped, and
an add-on can't redefine an enchantment's effects. The usual rules apply (never use a target as an ingredient
elsewhere). An add-on may also define a whole new enchantment, as in the section above.

**Let Fortune multiply your ores** — `data/runecast/fortune_ores/yourmod.json`:

```json
{"blocks": ["yourmod:tin_ore"]}
```

Only list ores whose drop can't be placed back as the same block (an ore that drops itself would be a dupe,
ADR 0003).

## Add a new kind of effect (Java)

Keep the mixin thin and the logic in `effect/` (see Architecture Constraints in CONTEXT.md).

**New attribute** — e.g. `swim_speed`:
1. `effect/SwimApplicator.java`: a functional interface with `ATTRIBUTE_ID` and a `DEFAULT` implementation,
   like `AttackApplicator`.
2. `EffectRegistry`: a map, a `registerSwim` method and a `computeSwim…` method using the existing
   `sumGenericEffects` / `foldGenericEffects` helpers.
3. `InitListener.init`: register the default applicator.
4. A mixin at the vanilla hook that calls the `EffectRegistry` method — nothing else.
5. A game-test scenario in `src/gametest/.../Scenarios.java` comparing enchanted vs. plain, like the
   existing effect scenarios.

**Custom effect** (logic a formula can't express) — currently supported for mining only: implement
`CustomMiningEffect` (see `UNDERWATER_MINING_BOOST`), register it in `InitListener`, and reference it from
JSON as `{"custom": "runecast:your_id"}`. A custom effect for another hook needs its own interface and
registry map, following the same pattern.

**Server safety:** effects that run on the server must not call client-only vanilla methods (e.g.
`PlayerInventory.getArmorStack` — use the `armor` array). These compile fine and crash dedicated servers;
`runGameTest` catches them when the scenario exercises the hook.
