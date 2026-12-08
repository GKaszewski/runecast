package dev.gabrielkaszewski.runecast.gametest;

import net.minecraft.server.MinecraftServer;
import net.minecraft.world.World;

public interface Scenario {
    /** Where a scenario runs; y is the platform block row. */
    record Site(MinecraftServer server, World world, int x, int y, int z) {}

    String name();

    void setUp(Site site);

    /** @return null on success, otherwise a failure description. */
    String check();
}
