package dev.gabrielkaszewski.runecast.recipe;

import dev.gabrielkaszewski.runecast.detection.RitualDetector;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class IngredientMetaTest {
    private static final String LAPIS_JSON = """
        {
          "enchantment": "runecast:aqua_affinity",
          "recipes": [{
            "from_level": 0, "to_level": 1,
            "targets": ["minecraft:iron_helmet"],
            "ingredients": [{"item": "minecraft:dye", "meta": 4, "count": 3}]
          }]
        }
        """;

    @BeforeEach
    void setup() {
        RecipeRegistry.loadFromList(RecipeRegistry.parseFile(LAPIS_JSON));
    }

    @Test
    void parsesOptionalMeta() {
        EnchantIngredient ing = RecipeRegistry.getAll().get(0).getIngredients().get(0);
        assertEquals(4, ing.getMeta());
        assertEquals("minecraft:dye@4", ing.matchKey());
    }

    @Test
    void ingredientWithoutMetaMatchesOnPlainId() {
        EnchantIngredient ing = new EnchantIngredient("minecraft:flint", 2);
        assertNull(ing.getMeta());
        assertEquals("minecraft:flint", ing.matchKey());
    }

    @Test
    void metaIngredientRejectsOtherVariantsOfSameItem() {
        // 3 bone meal (dye meta 15) must not stand in for lapis (dye meta 4)
        assertNull(RitualDetector.findMatch("minecraft:iron_helmet", Map.of(),
            Map.of("minecraft:dye", 3, EnchantIngredient.key("minecraft:dye", 15), 3)));
    }

    @Test
    void metaIngredientMatchesExactVariant() {
        assertNotNull(RitualDetector.findMatch("minecraft:iron_helmet", Map.of(),
            Map.of("minecraft:dye", 3, EnchantIngredient.key("minecraft:dye", 4), 3)));
    }
}
