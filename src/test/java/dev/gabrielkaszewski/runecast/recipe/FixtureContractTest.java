package dev.gabrielkaszewski.runecast.recipe;

import com.google.gson.Gson;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Contract shared with the Runecast Creator website: each creator/fixtures/<case> lists the add-on recipes
 * Runecast keeps when the case's files load after Runecast's own. The creator's Bun tests check the same files.
 */
class FixtureContractTest {
    private static final Path RUNECAST_RECIPES = Path.of("src/main/resources/data/runecast/enchant_recipes");
    private static final Path FIXTURES = Path.of("creator/fixtures");
    private static final Gson GSON = new Gson();

    record Kept(String enchantment, int fromLevel, int toLevel, List<String> targets) {}

    @Test
    void everyFixtureMatchesExpected() throws IOException {
        List<String> runecast = readJsonFiles(RUNECAST_RECIPES, null);
        List<Path> cases = list(FIXTURES).stream().filter(Files::isDirectory).toList();
        assertFalse(cases.isEmpty(), "no fixtures in " + FIXTURES);
        for (Path dir : cases) {
            RecipeRegistry.loadAll(runecast);
            int base = RecipeRegistry.getAll().size();
            List<String> all = new ArrayList<>(runecast);
            all.addAll(readJsonFiles(dir, "expected.json"));
            RecipeRegistry.loadAll(all);
            List<Kept> kept = RecipeRegistry.getAll().subList(base, RecipeRegistry.getAll().size()).stream()
                .map(r -> new Kept(r.getEnchantmentId(), r.getFromLevel(), r.getToLevel(), r.getTargets())).toList();
            assertEquals(expected(dir.resolve("expected.json")), kept, dir.getFileName().toString());
        }
    }

    private static List<Kept> expected(Path file) throws IOException {
        List<Kept> result = new ArrayList<>();
        for (JsonElement e : GSON.fromJson(Files.readString(file), JsonObject.class).getAsJsonArray("kept")) {
            JsonObject o = e.getAsJsonObject();
            List<String> targets = new ArrayList<>();
            o.getAsJsonArray("targets").forEach(t -> targets.add(t.getAsString()));
            result.add(new Kept(o.get("enchantment").getAsString(), o.get("from_level").getAsInt(),
                o.get("to_level").getAsInt(), targets));
        }
        return result;
    }

    private static List<String> readJsonFiles(Path dir, String exclude) throws IOException {
        List<String> contents = new ArrayList<>();
        for (Path p : list(dir)) {
            String name = p.getFileName().toString();
            if (name.endsWith(".json") && !name.equals(exclude)) contents.add(Files.readString(p));
        }
        return contents;
    }

    private static List<Path> list(Path dir) throws IOException {
        if (!Files.isDirectory(dir)) return List.of();
        try (Stream<Path> s = Files.list(dir)) {
            return s.sorted().toList();
        }
    }
}
