# ADR 0003: Loot Bonus Applies Only to Whitelisted Ores

## Status
Accepted

## Decision
The `loot_bonus` attribute (Fortune) grants extra drop rolls only for coal, diamond, redstone (both states) and lapis ore. Every other block gets no bonus. The whitelist lives in `LootApplicator`, not in recipe JSON, because it guards the attribute itself, whichever enchantment uses it.

## Reasons
- Extra rolls on any block a player can place again are an item dupe: a gold block drops itself; clay blocks and glowstone drop the items they are crafted from.
- Beta 1.7.3 has no Silk Touch, so whitelisted ores can't be placed back — no loop exists.

## Alternatives considered
- **All blocks**: trivially exploitable (place and break gold blocks).
- **"Drop differs from the block" rule**: still dupes clay and glowstone.
- **Per-recipe block list in JSON**: lets a data pack reintroduce the dupe; the guard belongs to the attribute.
