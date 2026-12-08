package dev.gabrielkaszewski.runecast.compat.ami;

import dev.gabrielkaszewski.runecast.nbt.EnchantmentNbt;
import dev.gabrielkaszewski.runecast.recipe.EnchantIngredient;
import dev.gabrielkaszewski.runecast.recipe.EnchantRecipe;
import dev.gabrielkaszewski.runecast.recipe.RecipeRegistry;
import dev.gabrielkaszewski.runecast.util.RomanNumerals;
import net.glasslauncher.mods.alwaysmoreitems.api.gui.StaticDrawable;
import net.glasslauncher.mods.alwaysmoreitems.api.recipe.BlankRecipeWrapper;
import net.glasslauncher.mods.alwaysmoreitems.gui.DrawableHelper;
import net.minecraft.client.Minecraft;
import net.minecraft.client.resource.language.TranslationStorage;
import net.minecraft.item.Item;
import net.minecraft.item.ItemStack;
import net.modificationstation.stationapi.api.registry.ItemRegistry;
import net.modificationstation.stationapi.api.util.Identifier;

import java.util.ArrayList;
import java.util.List;

/** One ritual step as AMI shows it: target (cycling through valid items) + ingredients → enchanted target. */
public class RitualRecipeWrapper extends BlankRecipeWrapper {
    private static final int TEXT_COLOR = 0x404040;

    private final String title;
    private final List<ItemStack> targets = new ArrayList<>();
    private final List<ItemStack> results = new ArrayList<>();
    private final List<ItemStack> ingredients = new ArrayList<>();

    public RitualRecipeWrapper(EnchantRecipe recipe) {
        String name = RecipeRegistry.getDisplayName(recipe.getEnchantmentId());
        if (name == null) name = recipe.getEnchantmentId();
        String from = recipe.getFromLevel() == 0 ? "" : " " + RomanNumerals.of(recipe.getFromLevel()) + " ->";
        title = name + from + " " + RomanNumerals.of(recipe.getToLevel());

        for (String id : recipe.getTargets()) {
            Item item = item(id);
            if (item == null) continue;
            targets.add(enchanted(item, recipe.getEnchantmentId(), recipe.getFromLevel()));
            results.add(enchanted(item, recipe.getEnchantmentId(), recipe.getToLevel()));
        }
        for (EnchantIngredient ing : recipe.getIngredients()) {
            Item item = item(ing.getItemId());
            if (item != null) ingredients.add(new ItemStack(item, ing.getCount(), ing.getMeta() == null ? 0 : ing.getMeta()));
        }
    }

    /** Usable only if every referenced item exists; recipes naming unknown items are hidden. */
    boolean isComplete(EnchantRecipe recipe) {
        return !targets.isEmpty() && ingredients.size() == recipe.getIngredients().size();
    }

    List<ItemStack> targets() { return targets; }
    List<ItemStack> ingredients() { return ingredients; }

    @Override
    public List<?> getInputs() {
        List<Object> inputs = new ArrayList<>();
        inputs.add(targets);
        inputs.addAll(ingredients);
        return inputs;
    }

    @Override
    public List<ItemStack> getOutputs() {
        return results;
    }

    @Override
    public void drawInfo(Minecraft minecraft, int width, int height, int mouseX, int mouseY) {
        Sprites.draw(minecraft, ingredients.size());
        minecraft.textRenderer.draw(title, 0, 0, TEXT_COLOR);
        String hint = TranslationStorage.getInstance().get("gui.runecast.ritual.hint");
        minecraft.textRenderer.draw(hint, 0, height - 8, TEXT_COLOR);
    }

    private static Item item(String id) {
        return ItemRegistry.INSTANCE.get(Identifier.of(id));
    }

    private static ItemStack enchanted(Item item, String enchantmentId, int level) {
        ItemStack stack = new ItemStack(item, 1);
        if (level > 0) EnchantmentNbt.setEnchantment(stack, enchantmentId, level);
        return stack;
    }

    /** Slot frames and arrow, positioned by {@link RitualRecipeCategory}'s layout. */
    private static final class Sprites {
        private static StaticDrawable slot;
        private static StaticDrawable arrow;

        static void draw(Minecraft minecraft, int ingredientCount) {
            if (slot == null) {
                slot = DrawableHelper.createDrawable("/gui/furnace.png", 55, 16, 18, 18);
                arrow = DrawableHelper.createDrawable("/gui/furnace.png", 176, 14, 24, 17);
            }
            slot.draw(minecraft, RitualRecipeCategory.TARGET_X, RitualRecipeCategory.ROW_Y);
            for (int i = 0; i < ingredientCount; i++) {
                slot.draw(minecraft, RitualRecipeCategory.ingredientX(i), RitualRecipeCategory.ingredientY(i));
            }
            arrow.draw(minecraft, RitualRecipeCategory.ARROW_X, RitualRecipeCategory.ROW_Y);
            slot.draw(minecraft, RitualRecipeCategory.RESULT_X, RitualRecipeCategory.ROW_Y);
        }
    }
}
