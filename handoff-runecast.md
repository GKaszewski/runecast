# Handoff: Runecast

Status as of 2026-12-08. Read with [README.md](README.md) (how to build, play, test) and [CONTEXT.md](CONTEXT.md) (domain vocabulary, effect system, file formats).

## State

v1 is feature-complete: 8 enchantments (Sharpness, Efficiency, Unbreaking, Feather Falling, Aqua Affinity, Knockback, Fortune, Reach), 24 data-driven recipes, ground-ritual detection, particle packet, tooltips.

Verified by:
- `./gradlew build` — unit tests for matching, recipe parsing, formulas, applicators.
- `./gradlew runGameTest` — 17 in-world scenarios on a headless dedicated server (ritual rules, every recipe item id, ingredient variants, each effect through its real mixin hook).
- Client launch smoke check (mod loads, no errors).

## Not covered by automated tests

Client-only paths: Reach (StationAPI `PlayerEvent.Reach`), success particles and sound, tooltips, glint (`client/GlintRenderer`), AMI ritual pages (`compat/ami`). Check these by hand in `runClient`.

## Open questions

- Recipe costs are a first pass at a steeper late-game curve; not playtested.
- Reach II can exceed a vanilla server's 6-block dig check at its outer edge (see README).

## Gotchas

- Gradle must run on JDK 25+, the game on JDK 21 (toolchain handles the game). Default system Java 8 can't launch the Gradle 9 wrapper.
- Vanilla methods that exist only in the client jar crash dedicated servers when called from common code (`PlayerInventory.getArmorStack` did). The merged dev jar does not mark them; the game test is how to catch them.
- GCAPI stays on 3.2.5: 3.3.0+gen2 conflicts with Glass Networking, which AlwaysMoreItems 1.10.4 requires.
