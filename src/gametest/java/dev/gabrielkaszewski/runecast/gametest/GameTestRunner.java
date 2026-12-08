package dev.gabrielkaszewski.runecast.gametest;

import net.minecraft.server.MinecraftServer;
import net.minecraft.world.World;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Drives the in-world scenarios from the dedicated server's tick loop:
 * warm up, set every scenario up side by side, let the world tick, check, write a report, stop the server.
 * Gradle's runGameTest task reads the report and fails the build on anything but PASS.
 */
public final class GameTestRunner {
    private static final int WARMUP_TICKS = 20;
    /** Settle timer is 20 ticks; leave generous slack for item physics and the detection pass. */
    private static final int RUN_TICKS = 100;
    private static final int SPACING = 8;
    private static final int PLATFORM_Y = 100;

    private enum Phase { WARMUP, RUNNING, DONE }

    private static Phase phase = Phase.WARMUP;
    private static int ticks;
    private static final List<Scenario> SCENARIOS = Scenarios.all();
    private static final Map<Scenario, Throwable> SETUP_ERRORS = new HashMap<>();

    private GameTestRunner() {}

    public static void onServerTick(MinecraftServer server) {
        if (phase == Phase.DONE) return;
        ticks++;
        World world = server.worlds[0];

        if (phase == Phase.WARMUP && ticks >= WARMUP_TICKS) {
            int x = world.getSpawnPos().x;
            int z = world.getSpawnPos().z;
            for (int i = 0; i < SCENARIOS.size(); i++) {
                Scenario s = SCENARIOS.get(i);
                try {
                    s.setUp(new Scenario.Site(server, world, x + i * SPACING, PLATFORM_Y, z));
                } catch (Throwable e) { // incl. NoSuchMethodError from client-only calls
                    SETUP_ERRORS.put(s, e);
                }
            }
            phase = Phase.RUNNING;
            ticks = 0;
        } else if (phase == Phase.RUNNING && ticks >= RUN_TICKS) {
            finish(server);
        }
    }

    private static void finish(MinecraftServer server) {
        phase = Phase.DONE;
        List<String> lines = new ArrayList<>();
        int failures = 0;
        for (Scenario s : SCENARIOS) {
            String error;
            try {
                error = SETUP_ERRORS.containsKey(s) ? "set-up threw " + SETUP_ERRORS.get(s) : s.check();
            } catch (Throwable e) {
                error = "threw " + e;
            }
            if (error == null) {
                lines.add("PASS " + s.name());
            } else {
                failures++;
                lines.add("FAIL " + s.name() + ": " + error);
            }
        }
        lines.add(failures == 0 ? "RESULT PASS" : "RESULT FAIL (" + failures + ")");
        lines.forEach(l -> System.out.println("[runecast-gametest] " + l));

        Path report = Path.of(System.getProperty("runecast.gametest.report", "gametest-report.txt"));
        try {
            Files.write(report, lines);
        } catch (IOException e) {
            System.err.println("[runecast-gametest] could not write report " + report + ": " + e);
        }
        server.stop();
    }
}
