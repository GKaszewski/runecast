# ADR 0003: Loot Bonus Applies Only to Whitelisted Ores

## Status
Accepted

## Decision
The `loot_bonus` attribute (Fortune) grants extra drop rolls only for whitelisted blocks; every other block gets no bonus. The whitelist is block ids in `data/runecast/fortune_ores/*.json`, merged from every loaded mod (Runecast ships coal, diamond, redstone in both states and lapis ore). It is separate from recipe JSON because it guards the attribute itself, whichever enchantment uses it.

## Reasons
- Extra rolls on any block a player can place again are an item dupe: a gold block drops itself; clay blocks and glowstone drop the items they are crafted from.
- Beta 1.7.3 has no Silk Touch, so whitelisted ores can't be placed back — no loop exists.

## Alternatives considered
- **All blocks**: trivially exploitable (place and break gold blocks).
- **"Drop differs from the block" rule**: still dupes clay and glowstone.
- **Per-recipe block list in JSON**: lets a data pack reintroduce the dupe; the guard belongs to the attribute.
- **Hardcoded list in `LootApplicator`** (the original decision): modded ores could never get Fortune. Moved to data so other mods can list their ores; a mod that lists a block that drops itself reintroduces the dupe, which is that mod's responsibility.
