# Changelog

## [Unreleased]

### Added
- Knockback (I–II), Fortune (I–II) and Reach (I–II) enchantments.
- Optional `meta` on recipe ingredients to require an item variant (Aqua Affinity now takes lapis, not any dye).
- In-world end-to-end tests: `./gradlew runGameTest`.
- Enchantment glint on enchanted items in inventory, hotbar and hand.
- Recipes above `max_level`, or that don't raise the level, are rejected at load with a logged error.
- Guide for adding recipes and enchantments: `docs/adding-enchantments.md`.
- Mod compatibility: any mod can ship `data/runecast/enchant_recipes/*.json` add-ons that make its items
  enchantable, and `data/runecast/fortune_ores/*.json` to let Fortune multiply its ores.
- AlwaysMoreItems integration: a "Runecast Ritual" recipe page for every loaded recipe (optional dependency).

### Changed
- Rebalanced recipes: cheap entry levels, top levels need gold, glowstone or diamonds and better tool tiers.
- Fortune only adds drops for listed ores (vanilla: coal, diamond, redstone, lapis), so placeable blocks can't be duplicated.
- Knockback strength now scales with level.
- Updated StationAPI 2.0.0-alpha.6.5, Fabric Loader 0.20.1, Loom 1.19.7, Gradle 9.9.3, AlwaysMoreItems 1.10.4 (+ Glass Networking), Gson 2.15.0, JUnit 6.1.3.

### Fixed
- Feather Falling crashed dedicated servers when a player landed wearing boots.
- Sharpness added no damage: its bonus was a second hit swallowed by invulnerability frames.
- Aqua Affinity did nothing: mining only read the held tool, not the worn helmet.
- Recipes failed to load in development runs where classes and resources are separate roots.
