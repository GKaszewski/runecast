# ADR 0002: Data-Driven JSON Recipes

## Status
Accepted

## Decision
Enchanting recipes are defined in JSON files at `data/runecast/enchant_recipes/<enchantment_id>.json`, loaded by a custom directory scanner at startup. One file per enchantment.

Every loaded mod is scanned for the same directory, so other mods can ship add-on files. Several files may name one enchantment: the first file (Runecast's own come first) to set `max_level`, `display_name` or `effects` wins; later files only add recipes, capped by that `max_level`.

## Reasons
- Adding enchantments requires zero Java changes
- `data/` is the correct semantic location for game logic (vs `assets/` for visuals)
- StationAPI's built-in recipe system only covers crafting/smelting — not applicable
- Modded items can't be named in Runecast's files without depending on those mods; add-ons let each mod enchant its own items and own their balance

## Alternatives considered
- **Hardcoded Java registry**: simpler initially, but requires code changes per enchantment
- **`assets/` directory**: works technically, wrong semantic convention
- **StationAPI recipe system**: only handles crafting/smelting recipe types
