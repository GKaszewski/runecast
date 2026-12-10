package dev.gabrielkaszewski.runecast.util;

import net.minecraft.block.Block;
import net.modificationstation.stationapi.api.registry.BlockRegistry;
import net.modificationstation.stationapi.api.util.Identifier;

public final class BlockIds {
    private BlockIds() {}

    public static String resolve(Block block) {
        if (block == null) return null;
        Identifier id = BlockRegistry.INSTANCE.getId(block);
        return id == null ? null : id.toString();
    }
}
