package dev.gabrielkaszewski.runecast.recipe;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class RecipeLevelValidationTest {
    private static String file(String maxLevel, String... recipes) {
        return """
            {"enchantment": "runecast:test", %s "recipes": [%s]}
            """.formatted(maxLevel == null ? "" : "\"max_level\": " + maxLevel + ",", String.join(",", recipes));
    }

    private static String recipe(int from, int to) {
        return """
            {"from_level": %d, "to_level": %d, "targets": ["minecraft:wooden_sword"],
             "ingredients": [{"item": "minecraft:flint", "count": 1}]}
            """.formatted(from, to);
    }

    private static List<Integer> loadedToLevels(String json) {
        RecipeRegistry.loadJsonFileForTest(json);
        return RecipeRegistry.getAll().stream().map(EnchantRecipe::getToLevel).toList();
    }

    @Test
    void keepsRecipesUpToMaxLevel() {
        assertEquals(List.of(1, 2), loadedToLevels(file("2", recipe(0, 1), recipe(1, 2))));
    }

    @Test
    void skipsRecipeBeyondMaxLevel() {
        assertEquals(List.of(1, 2), loadedToLevels(file("2", recipe(0, 1), recipe(1, 2), recipe(2, 3))));
    }

    @Test
    void skipsRecipeThatDoesNotRaiseTheLevel() {
        assertEquals(List.of(1), loadedToLevels(file("3", recipe(0, 1), recipe(2, 2), recipe(2, 1))));
    }

    @Test
    void withoutMaxLevelOnlyOrderingIsChecked() {
        assertEquals(List.of(1, 7), loadedToLevels(file(null, recipe(0, 1), recipe(1, 7), recipe(3, 3))));
    }
}
