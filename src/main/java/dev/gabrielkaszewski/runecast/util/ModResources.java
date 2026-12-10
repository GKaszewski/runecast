package dev.gabrielkaszewski.runecast.util;

import net.fabricmc.loader.api.FabricLoader;
import net.fabricmc.loader.api.ModContainer;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import java.util.stream.Stream;

/**
 * Reads Runecast data files from every loaded mod, so other mods can ship add-ons in their own jar
 * under the same {@code data/runecast/...} path.
 */
public final class ModResources {
    private static final String RUNECAST = "runecast";
    private static final Logger LOGGER = LogManager.getLogger(RUNECAST);

    private ModResources() {}

    /**
     * Contents of every {@code .json} file in directory {@code dir} of each loaded mod. Runecast's own files come
     * first, then other mods' by mod id, each mod's files by name, so load order is stable.
     */
    public static List<String> readJsonFiles(String dir) {
        List<ModContainer> mods = new ArrayList<>(FabricLoader.getInstance().getAllMods());
        mods.sort(Comparator.comparing((ModContainer m) -> !m.getMetadata().getId().equals(RUNECAST))
            .thenComparing(m -> m.getMetadata().getId()));
        Set<String> seen = new HashSet<>(); // dev runs can expose one resource root through several containers
        List<String> contents = new ArrayList<>();
        for (ModContainer mod : mods) {
            // findPath searches every root: dev runs split classes and resources into separate roots.
            Path path = mod.findPath(dir).filter(Files::isDirectory).orElse(null);
            if (path == null || !seen.add(path.toUri().toString())) continue;
            List<Path> files;
            try (Stream<Path> list = Files.list(path)) {
                files = list.filter(p -> p.toString().endsWith(".json")).sorted().toList();
            } catch (IOException e) {
                throw new RuntimeException("Failed to list " + dir + " in mod " + mod.getMetadata().getId(), e);
            }
            for (Path file : files) {
                try {
                    contents.add(Files.readString(file));
                } catch (IOException e) {
                    throw new RuntimeException("Failed to read " + file + " in mod " + mod.getMetadata().getId(), e);
                }
            }
            if (!mod.getMetadata().getId().equals(RUNECAST) && !files.isEmpty()) {
                LOGGER.info("[Runecast] Loaded {} file(s) from {} in mod {}", files.size(), dir, mod.getMetadata().getId());
            }
        }
        return contents;
    }
}
