# Runecast — Domain Glossary

## Core Terms

**Enchantment**
A named modifier applied to an item, stored as NBT on the `ItemStack`. Has an id, a current level, and a max level. Each enchantment is one JSON file that declares both its recipes and its `EffectDefinition`.

**Target**
The single item on the ground (as `ItemEntity`) that is being enchanted. Must be listed in a recipe's `targets`. Exactly one valid target may be in the ritual radius — if several are, nothing triggers (ADR 0001). The target's tick drives detection.

**Ingredient**
A vanilla item dropped on the ground within the ritual radius of the target. Consumed server-side when a recipe matches; surplus is left on the ground. Ingredients are never tools, weapons, or armor — those are reserved for targets.

**Ingredient Variant (meta)**
An ingredient may require a specific item metadata, e.g. lapis lazuli is `minecraft:dye` with `meta` 4. Without `meta`, every variant of the item counts. A ritual cluster counts each stack under its plain id and under `id@meta`.

**Recipe**
A JSON rule mapping `(target type, from_level, ingredient set)` → `to_level`. Loaded at startup from `data/runecast/enchant_recipes/` in Runecast and in any other mod (ADR 0002); another mod's file can add its items as targets of an existing enchantment. Multiple entries per file allow incremental leveling and level skipping.

**Ritual**
Placing a target and ingredients within range. Valid when exactly one target and all required ingredients (with counts, and variants where specified) are in the ritual radius. Fires after the settle timer, re-validated at fire time.

**Ritual Radius**
1 block. All `ItemEntity`s within a 1-block AABB around the target are part of the ritual.

**Settle Timer**
A 20-tick countdown (named constant) that starts when a valid ritual is detected on the target's tick. Re-validated only at fire time — mid-timer invalidation does not cancel it.

## Effect System

**Effect**
A modifier an enchantment applies at use time. Two kinds, both declared in the enchantment's JSON:
- **Generic** — an attribute plus a formula, fully JSON-defined: `{"attribute": "mining_speed", "shape": "additive_multiplier", "per_level": 0.3}`.
- **Custom** — references a named Java implementation: `{"custom": "runecast:underwater_mining_boost"}`. For conditional behavior a formula can't express.

**Attribute**
A game property a Generic effect modifies. Each has one `…Applicator` in Java, invoked from a mixin hook:

| Attribute | Hook | Read from |
|---|---|---|
| `mining_speed` | block breaking speed | held item + worn armor |
| `attack_damage` | melee hit, folded into vanilla's damage call | held item |
| `knockback_bonus` | landed melee hit | held item |
| `fall_damage_reduction` | landing | boots |
| `durability_skip_chance` | `ItemStack.damage` | the damaged item |
| `loot_bonus` | `Block.afterBreak` — listed ores only, `data/runecast/fortune_ores/` (ADR 0003) | held item |
| `reach_distance` | StationAPI `PlayerEvent.Reach` (client) | held item |

**Formula**
A function of enchantment level producing the value passed to an applicator:
- `additive_multiplier` — `1 + per_level * level` (a multiplier)
- `additive_flat` — `per_level * level` (a bonus; integral hooks round it)
- `reductive` — `max(1 - per_level * level, 1 - cap)` (the fraction that remains)
- `inverse_chance` — `1 / (level + denominator)` (probability the durability loss happens)

**EffectRegistry**
Maps attribute ids → applicators and custom ids → custom effects, holds loaded `EffectDefinition`s, and computes the combined effect of an item's enchantments for each hook.

**EffectDefinition**
Enchantment id, display name, max level, and list of `Effect`s, parsed from the enchantment's JSON.

## Architecture Constraints

**Thin mixins:** Mixin classes only gather context and call into the domain (`EffectRegistry`, applicators, detection). Pattern: Mixin → domain class.

**Client/server split:** Beta 1.7.3 has no integrated server. Server-side events that need a client effect (particles) use an explicit packet. Some vanilla methods exist only in the client jar (e.g. `PlayerInventory.getArmorStack`) — calling them from common code crashes dedicated servers. The game test (see README) exercises the server path to catch this.

**Decoupled from Minecraft:** Domain logic avoids Minecraft imports where possible; matching (`RitualScanner`, `RitualDetector`) is pure and unit-tested.

## Enchantments

| ID | Max | Targets | Effect |
|---|---|---|---|
| `runecast:sharpness` | V | swords | +0.5 damage/level |
| `runecast:efficiency` | V | pickaxes, shovels, axes | ×(1 + 0.3/level) mining speed |
| `runecast:unbreaking` | III | pickaxes, swords, boots | durability loss chance 1/(level+1) |
| `runecast:feather_falling` | IV | boots | fall distance −20%/level (cap 80%) |
| `runecast:aqua_affinity` | I | helmets | ×5 mining speed underwater |
| `runecast:knockback` | II | swords | +0.5 push/level |
| `runecast:fortune` | II | pickaxes | +1 drop roll/level on coal, diamond, redstone, lapis ore |
| `runecast:reach` | II | swords, pickaxes, shovels, axes | +1 block reach/level |

Higher levels are restricted to better tiers (see the JSON files).

## NBT Format

```
{Enchantments: [{id: "runecast:sharpness", lvl: 2}]}
```

## Recipe File Format

One JSON file per enchantment at `src/main/resources/data/runecast/enchant_recipes/<id>.json`:
```json
{
  "display_name": "Aqua Affinity",
  "enchantment": "runecast:aqua_affinity",
  "max_level": 1,
  "effects": [{"custom": "runecast:underwater_mining_boost"}],
  "recipes": [
    {
      "from_level": 0,
      "to_level": 1,
      "targets": ["minecraft:iron_helmet"],
      "ingredients": [
        {"item": "minecraft:dye", "meta": 4, "count": 3},
        {"item": "minecraft:clay_ball", "count": 4}
      ]
    }
  ]
}
```
