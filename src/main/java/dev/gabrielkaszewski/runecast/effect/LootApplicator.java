package dev.gabrielkaszewski.runecast.effect;

@FunctionalInterface
public interface LootApplicator {
    String ATTRIBUTE_ID = "loot_bonus";

    /**
     * Extra rolls only for listed ores ({@link BonusOres}). Anything a player can place again (gold blocks,
     * clay, glowstone...) would turn extra rolls into an item dupe.
     */
    LootApplicator DEFAULT = (fv, blockId) -> BonusOres.contains(blockId) ? fv : 0f;

    /**
     * @param formulaValue result of Formula.evaluate(level)
     * @param blockId      registry id of the block that was broken, or null if unregistered
     * @return number of extra drop-stack rolls to perform (rounded to int by caller)
     */
    float apply(float formulaValue, String blockId);
}
