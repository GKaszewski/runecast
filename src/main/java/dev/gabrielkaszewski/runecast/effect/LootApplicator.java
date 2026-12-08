package dev.gabrielkaszewski.runecast.effect;

import net.minecraft.block.Block;

@FunctionalInterface
public interface LootApplicator {
    String ATTRIBUTE_ID = "loot_bonus";

    /**
     * Extra rolls only for ores that drop a different item than themselves. Anything a player can
     * place again (gold blocks, clay, glowstone...) would turn extra rolls into an item dupe.
     */
    LootApplicator DEFAULT = (fv, block) -> isBonusOre(block) ? fv : 0f;

    /**
     * @param formulaValue result of Formula.evaluate(level)
     * @param block        the block that was broken
     * @return number of extra drop-stack rolls to perform (rounded to int by caller)
     */
    float apply(float formulaValue, Block block);

    static boolean isBonusOre(Block block) {
        return block != null && (block == Block.COAL_ORE || block == Block.DIAMOND_ORE || block == Block.LAPIS_ORE
            || block == Block.REDSTONE_ORE || block == Block.LIT_REDSTONE_ORE);
    }
}
