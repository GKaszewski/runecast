# Runecast

Enchant tools and gear by throwing items on the ground. A [StationAPI](https://github.com/ModificationStation/StationAPI) mod for Minecraft Beta 1.7.3.

## How it works

Drop the item you want to enchant (the **target**) and the ingredients for the next level within one block of each other. After a second, if the recipe matches, the ingredients are consumed and the target gains the enchantment, with enchanting-table particles and a chime.

- Only one target may be in range, or nothing happens.
- Levels go up one step at a time; each step has its own recipe.
- Extra ingredients stay on the ground.
- Enchanted items shimmer with a glint (inventory, hotbar, in hand) and list their enchantments in the tooltip, e.g. *Sharpness II*.
- With [AlwaysMoreItems](https://github.com/Glass-Series/Always-More-Items) installed, look up an item's recipes or uses to see the **Runecast Ritual** pages: target, ingredients and result for every recipe, generated from the loaded JSON. AMI is optional.

## Recipes

Recipes live in `src/main/resources/data/runecast/enchant_recipes/`, one JSON file per enchantment. To add or change one, see [docs/adding-enchantments.md](docs/adding-enchantments.md).

| Level | Ingredients | Target tiers |
|---|---|---|
| **Sharpness** | | |
| — → I | 2× flint | wooden, stone, iron, golden, diamond |
| I → II | 4× flint, 1× iron ingot | wooden, stone, iron, golden, diamond |
| II → III | 6× flint, 3× iron ingot | iron, golden, diamond |
| III → IV | 8× flint, 2× gold ingot, 1× diamond | iron, golden, diamond |
| IV → V | 12× flint, 4× gold ingot, 3× diamond | diamond |
| **Efficiency** | | |
| — → I | 2× redstone | wooden, stone, iron, golden, diamond |
| I → II | 4× redstone, 1× iron ingot | wooden, stone, iron, golden, diamond |
| II → III | 6× redstone, 3× iron ingot | iron, golden, diamond |
| III → IV | 8× redstone, 4× glowstone dust, 2× gold ingot | iron, golden, diamond |
| IV → V | 12× redstone, 8× glowstone dust, 2× diamond | diamond |
| **Unbreaking** | | |
| — → I | 2× obsidian | wooden, stone, leather, chainmail, iron, golden, diamond |
| I → II | 4× obsidian, 3× iron ingot | iron, golden, diamond |
| II → III | 8× obsidian, 2× diamond | diamond |
| **Feather Falling** | | |
| — → I | 4× feather | leather, chainmail, iron, golden, diamond |
| I → II | 6× feather, 2× string | leather, chainmail, iron, golden, diamond |
| II → III | 8× feather, 4× string, 1× slime ball | chainmail, iron, golden, diamond |
| III → IV | 12× feather, 3× slime ball, 1× diamond | iron, golden, diamond |
| **Aqua Affinity** | | |
| — → I | 3× lapis lazuli, 4× clay ball | leather, chainmail, iron, golden, diamond |
| **Knockback** | | |
| — → I | 4× slime ball | wooden, stone, iron, golden, diamond |
| I → II | 8× slime ball, 2× piston | iron, golden, diamond |
| **Fortune** | | |
| — → I | 8× lapis lazuli, 4× gold ingot | iron, golden, diamond |
| I → II | 16× lapis lazuli, 8× gold ingot, 3× diamond | diamond |
| **Reach** | | |
| — → I | 1× fishing rod, 4× string | wooden, stone, iron, golden, diamond |
| I → II | 2× fishing rod, 4× glowstone dust, 1× diamond | iron, golden, diamond |

Targets by enchantment: Sharpness, Knockback → swords · Efficiency → pickaxes, shovels, axes · Unbreaking → pickaxes, swords, boots · Feather Falling → boots · Aqua Affinity → helmets · Fortune → pickaxes · Reach → swords and digging tools.

Fortune only affects coal, diamond, redstone and lapis ore ([ADR 0003](docs/adr/0003-fortune-ore-whitelist.md)). Reach is applied on the client (base reach 4 blocks, +1 per level). A vanilla Beta server ignores digs whose block centre is more than 6 blocks away, so on multiplayer Reach I always works but blocks at the very edge of Reach II may not break.

## Runecast Creator

Making an add-on for your own mod? The **[Runecast Creator](https://gkaszewski.github.io/runecast/)** builds the
JSON files in the browser, checks them against the same rules Runecast uses, and gives you a zip to unzip into
your mod's `src/main/resources`. It always matches the latest Runecast release. Source: [`creator/`](creator/).

Maintainers: the site is deployed by CI when a `v*` tag is pushed. Enable it once under
**Settings → Pages → Source: GitHub Actions**. Run it locally with `cd creator && bun install && bun run dev`;
tests: `bun run test`.

## Development

Requires two JDKs: **25+ to run Gradle** (loom 1.19) and **21 to run the game** (the Beta client needs `java.applet`, removed in JDK 26). The build picks JDK 21 for game runs automatically via a Gradle toolchain; point Gradle itself at a newer JDK:

```sh
export JAVA_HOME=/usr/lib/jvm/java-27-openjdk   # or any JDK 25+
./gradlew build          # compile + unit tests
./gradlew runGameTest    # in-world end-to-end tests (headless dedicated server)
./gradlew runClient      # play
```

### Game test

`runGameTest` starts a dedicated server with a throwaway world (`run/gametest/`) and a dev-only mod from `src/gametest/`. It drops real items, lets the world tick, drives the real mixin hooks with an unconnected server-side player, then writes `run/gametest/gametest-report.txt` and stops the server. The task fails unless every scenario passes. It covers the ritual rules, every recipe item id, ingredient variants, and each enchantment's effect. Client-only parts — Reach, particles, tooltips, glint and the AMI pages — need a manual check.

### Layout

- `detection/` — ritual scanning, timer, applying the enchantment
- `recipe/` — JSON loading and recipe types
- `effect/` — effect definitions, formulas, one applicator per attribute
- `mixin/` — thin hooks into vanilla
- `nbt/`, `packet/`, `events/init/` — NBT storage, particle packet, StationAPI listeners
- `client/`, `mixin/client/` — enchantment glint
- `compat/ami/` — AlwaysMoreItems recipe pages

Domain vocabulary: [CONTEXT.md](CONTEXT.md). Decisions: [docs/adr/](docs/adr/).

## License

CC0-1.0
