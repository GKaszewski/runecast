package dev.gabrielkaszewski.runecast.recipe;

import com.google.gson.*;
import dev.gabrielkaszewski.runecast.effect.*;
import dev.gabrielkaszewski.runecast.util.ModResources;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;

import java.util.*;

public final class RecipeRegistry {
    private static final String RECIPE_DIR = "data/runecast/enchant_recipes";
    private static final List<EnchantRecipe> RECIPES = new ArrayList<>();
    private static final Gson GSON = new Gson();
    private static final Logger LOGGER = LogManager.getLogger("runecast");
    private static final Map<String, String> DISPLAY_NAMES = new LinkedHashMap<>();

    private RecipeRegistry() {}

    /** Loads recipe files from Runecast and from every other mod that ships them (see {@link #loadAll}). */
    public static List<EffectDefinition> load() {
        List<String> files = ModResources.readJsonFiles(RECIPE_DIR);
        if (files.isEmpty()) {
            LOGGER.warn("[Runecast] No recipe files found at {} — no enchantments will be available", RECIPE_DIR);
        }
        return loadAll(files);
    }

    /**
     * Several files may name the same enchantment: an add-on file (e.g. from another mod) needs only
     * {@code enchantment} and {@code recipes}. The first file to declare {@code max_level}, {@code display_name}
     * or {@code effects} for an enchantment wins, and every file's recipes are capped by that {@code max_level}.
     */
    static List<EffectDefinition> loadAll(List<String> jsons) {
        RECIPES.clear();
        DISPLAY_NAMES.clear();
        List<JsonObject> roots = jsons.stream().map(j -> GSON.fromJson(j, JsonObject.class)).toList();
        Map<String, Integer> maxLevels = new HashMap<>();
        Map<String, EffectDefinition> defs = new LinkedHashMap<>();
        for (JsonObject root : roots) {
            String id = root.get("enchantment").getAsString();
            if (root.has("max_level")) {
                int max = root.get("max_level").getAsInt();
                Integer first = maxLevels.putIfAbsent(id, max);
                if (first != null && first != max) {
                    LOGGER.warn("[Runecast] Ignoring max_level {} for {}: already set to {}", max, id, first);
                }
            }
            if (root.has("display_name")) DISPLAY_NAMES.putIfAbsent(id, root.get("display_name").getAsString());
            if (root.has("effects")) {
                if (defs.containsKey(id)) {
                    LOGGER.warn("[Runecast] Ignoring duplicate effects for {}: an earlier file defines them", id);
                } else {
                    defs.put(id, parseEffectDefinition(root));
                }
            }
        }
        for (JsonObject root : roots) {
            RECIPES.addAll(validLevels(parseRecipes(root), maxLevels.get(root.get("enchantment").getAsString())));
        }
        return new ArrayList<>(defs.values());
    }

    /**
     * Drops (and logs) recipes that don't raise the level or go past {@code maxLevel}, so a data typo
     * can't create e.g. Sharpness VI. Without {@code max_level} in the file, only the ordering is checked.
     */
    private static List<EnchantRecipe> validLevels(List<EnchantRecipe> recipes, Integer maxLevel) {
        List<EnchantRecipe> valid = new ArrayList<>();
        for (EnchantRecipe r : recipes) {
            if (r.getToLevel() <= r.getFromLevel()) {
                LOGGER.error("[Runecast] Skipping {} recipe {} -> {}: to_level must be above from_level",
                    r.getEnchantmentId(), r.getFromLevel(), r.getToLevel());
            } else if (maxLevel != null && r.getToLevel() > maxLevel) {
                LOGGER.error("[Runecast] Skipping {} recipe {} -> {}: above max_level {}",
                    r.getEnchantmentId(), r.getFromLevel(), r.getToLevel(), maxLevel);
            } else {
                valid.add(r);
            }
        }
        return valid;
    }

    private static EffectDefinition parseEffectDefinition(JsonObject root) {
        String enchantmentId = root.get("enchantment").getAsString();
        String displayName = root.has("display_name") ? root.get("display_name").getAsString() : enchantmentId;
        int maxLevel = root.has("max_level") ? root.get("max_level").getAsInt() : 1;
        List<Effect> effects = new ArrayList<>();
        for (JsonElement elem : root.getAsJsonArray("effects")) {
            JsonObject obj = elem.getAsJsonObject();
            if (obj.has("custom")) {
                effects.add(new Effect.Custom(obj.get("custom").getAsString()));
            } else {
                effects.add(new Effect.Generic(
                    obj.get("attribute").getAsString(),
                    parseFormula(obj)
                ));
            }
        }
        return new EffectDefinition(enchantmentId, displayName, maxLevel, effects);
    }

    private static Formula parseFormula(JsonObject obj) {
        String shape = obj.get("shape").getAsString();
        return switch (shape) {
            case "additive_multiplier" -> new Formula.AdditiveMul(obj.get("per_level").getAsFloat());
            case "additive_flat"       -> new Formula.AdditiveFlat(obj.get("per_level").getAsFloat());
            case "reductive"           -> new Formula.Reductive(
                                             obj.get("per_level").getAsFloat(),
                                             obj.get("cap").getAsFloat());
            case "inverse_chance"      -> new Formula.InverseChance(obj.get("denominator").getAsFloat());
            default -> throw new IllegalArgumentException("Unknown formula shape: " + shape);
        };
    }

    public static List<EnchantRecipe> parseFile(String json) {
        return parseRecipes(GSON.fromJson(json, JsonObject.class));
    }

    private static List<EnchantRecipe> parseRecipes(JsonObject root) {
        String enchantmentId = root.get("enchantment").getAsString();

        JsonArray recipesArr = root.getAsJsonArray("recipes");
        List<EnchantRecipe> result = new ArrayList<>();
        for (JsonElement elem : recipesArr) {
            JsonObject obj = elem.getAsJsonObject();
            int fromLevel = obj.get("from_level").getAsInt();
            int toLevel = obj.get("to_level").getAsInt();
            List<String> targets = new ArrayList<>();
            for (JsonElement t : obj.getAsJsonArray("targets")) {
                targets.add(t.getAsString());
            }
            List<EnchantIngredient> ingredients = new ArrayList<>();
            for (JsonElement i : obj.getAsJsonArray("ingredients")) {
                JsonObject ing = i.getAsJsonObject();
                ingredients.add(new EnchantIngredient(
                    ing.get("item").getAsString(),
                    ing.has("meta") ? ing.get("meta").getAsInt() : null,
                    ing.get("count").getAsInt()
                ));
            }
            result.add(new EnchantRecipe(enchantmentId, fromLevel, toLevel, targets, ingredients));
        }
        return result;
    }

    static String parseDisplayName(String json) {
        JsonObject root = GSON.fromJson(json, JsonObject.class);
        return root.has("display_name") ? root.get("display_name").getAsString() : null;
    }

    public static List<EnchantRecipe> getAll() {
        return Collections.unmodifiableList(RECIPES);
    }

    public static String getDisplayName(String enchantmentId) {
        return DISPLAY_NAMES.get(enchantmentId);
    }

    public static void loadFromList(List<EnchantRecipe> recipes) {
        RECIPES.clear();
        DISPLAY_NAMES.clear();
        RECIPES.addAll(recipes);
    }

    static void putDisplayName(String enchantmentId, String displayName) {
        DISPLAY_NAMES.put(enchantmentId, displayName);
    }
}
