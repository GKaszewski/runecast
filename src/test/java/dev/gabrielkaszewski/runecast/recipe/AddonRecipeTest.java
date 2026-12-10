package dev.gabrielkaszewski.runecast.recipe;

import dev.gabrielkaszewski.runecast.effect.EffectDefinition;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** Another mod ships a file naming an existing enchantment to add its own items as targets. */
class AddonRecipeTest {
    private static final String BASE = """
        {"enchantment": "runecast:edge", "display_name": "Edge", "max_level": 2,
         "effects": [{"attribute": "attack_damage", "shape": "additive_flat", "per_level": 1.0}],
         "recipes": [%s]}
        """.formatted(recipe(0, 1, "minecraft:iron_sword"));

    private static String recipe(int from, int to, String target) {
        return """
            {"from_level": %d, "to_level": %d, "targets": ["%s"],
             "ingredients": [{"item": "minecraft:flint", "count": 1}]}
            """.formatted(from, to, target);
    }

    private static String addon(String extraFields, String... recipes) {
        return """
            {"enchantment": "runecast:edge", %s "recipes": [%s]}
            """.formatted(extraFields, String.join(",", recipes));
    }

    @Test
    void addonTargetsJoinTheBaseEnchantment() {
        List<EffectDefinition> defs = RecipeRegistry.loadAll(List.of(BASE,
            addon("", recipe(0, 1, "othermod:copper_sword"), recipe(1, 2, "othermod:copper_sword"))));

        assertEquals(1, defs.size());
        assertEquals("Edge", defs.get(0).displayName());
        assertTrue(RecipeRegistry.getAll().stream().anyMatch(r -> r.getTargets().contains("othermod:copper_sword")
            && r.getToLevel() == 2));
    }

    @Test
    void addonRecipesAreCappedByTheBaseMaxLevel() {
        RecipeRegistry.loadAll(List.of(BASE, addon("", recipe(2, 3, "othermod:copper_sword"))));

        assertTrue(RecipeRegistry.getAll().stream().noneMatch(r -> r.getTargets().contains("othermod:copper_sword")));
    }

    @Test
    void addonCannotOverrideBaseDefinition() {
        String hijack = addon("""
            "display_name": "Hijacked", "max_level": 9,
            "effects": [{"attribute": "attack_damage", "shape": "additive_flat", "per_level": 50.0}],
            """, recipe(2, 9, "othermod:copper_sword"));

        List<EffectDefinition> defs = RecipeRegistry.loadAll(List.of(BASE, hijack));

        assertEquals(1, defs.size());
        assertEquals(2, defs.get(0).maxLevel());
        assertEquals("Edge", RecipeRegistry.getDisplayName("runecast:edge"));
        assertTrue(RecipeRegistry.getAll().stream().noneMatch(r -> r.getToLevel() == 9));
    }
}
