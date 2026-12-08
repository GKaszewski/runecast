package dev.gabrielkaszewski.runecast.compat.ami;

import net.glasslauncher.mods.alwaysmoreitems.api.gui.AMIDrawable;
import net.glasslauncher.mods.alwaysmoreitems.api.gui.GuiItemStackGroup;
import net.glasslauncher.mods.alwaysmoreitems.api.gui.RecipeLayout;
import net.glasslauncher.mods.alwaysmoreitems.api.recipe.RecipeCategory;
import net.glasslauncher.mods.alwaysmoreitems.api.recipe.RecipeWrapper;
import net.glasslauncher.mods.alwaysmoreitems.gui.DrawableHelper;
import net.minecraft.client.Minecraft;
import net.minecraft.client.resource.language.TranslationStorage;

/**
 * Layout: title, then [target] [ingredients, 4 per row] -> [result], then a hint line.
 * Sized at registration for the largest ingredient list, so any recipe data fits.
 */
public class RitualRecipeCategory implements RecipeCategory {
    public static final String UID = "runecast:ritual";

    static final int SLOT = 18;
    static final int PER_ROW = 4;
    static final int ROW_Y = 11;
    static final int TARGET_X = 0;
    static final int INGREDIENTS_X = 24;
    static final int ARROW_X = INGREDIENTS_X + PER_ROW * SLOT + 4;
    static final int RESULT_X = ARROW_X + 28;
    private static final int WIDTH = RESULT_X + SLOT;
    private static final int HINT_HEIGHT = 12;

    private final AMIDrawable background;

    public RitualRecipeCategory(int maxIngredients) {
        int rows = Math.max(1, (maxIngredients + PER_ROW - 1) / PER_ROW);
        background = DrawableHelper.createBlankDrawable(WIDTH, ROW_Y + rows * SLOT + HINT_HEIGHT);
    }

    static int ingredientX(int i) { return INGREDIENTS_X + (i % PER_ROW) * SLOT; }
    static int ingredientY(int i) { return ROW_Y + (i / PER_ROW) * SLOT; }

    @Override public String getUid() { return UID; }

    @Override public String getTitle() { return TranslationStorage.getInstance().get("gui.runecast.ritual"); }

    @Override public AMIDrawable getBackground() { return background; }

    @Override public void drawExtras(Minecraft minecraft) {}

    @Override public void drawAnimations(Minecraft minecraft) {}

    @Override
    public void setRecipe(RecipeLayout layout, RecipeWrapper wrapper) {
        RitualRecipeWrapper ritual = (RitualRecipeWrapper) wrapper;
        GuiItemStackGroup stacks = layout.getItemStacks();
        stacks.init(0, true, TARGET_X, ROW_Y);
        stacks.set(0, ritual.targets());
        int slot = 1;
        for (int i = 0; i < ritual.ingredients().size(); i++, slot++) {
            stacks.init(slot, true, ingredientX(i), ingredientY(i));
            stacks.set(slot, ritual.ingredients().get(i));
        }
        stacks.init(slot, false, RESULT_X, ROW_Y);
        stacks.set(slot, ritual.getOutputs());
    }
}
