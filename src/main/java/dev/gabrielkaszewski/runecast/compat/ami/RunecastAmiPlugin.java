package dev.gabrielkaszewski.runecast.compat.ami;

import dev.gabrielkaszewski.runecast.recipe.EnchantRecipe;
import dev.gabrielkaszewski.runecast.recipe.RecipeRegistry;
import net.glasslauncher.mods.alwaysmoreitems.api.AMIHelpers;
import net.glasslauncher.mods.alwaysmoreitems.api.ItemRegistry;
import net.glasslauncher.mods.alwaysmoreitems.api.ModPluginProvider;
import net.glasslauncher.mods.alwaysmoreitems.api.ModRegistry;
import net.glasslauncher.mods.alwaysmoreitems.api.SyncableRecipe;
import net.glasslauncher.mods.alwaysmoreitems.api.recipe.RecipeHandler;
import net.glasslauncher.mods.alwaysmoreitems.api.recipe.RecipeWrapper;
import net.minecraft.nbt.NbtCompound;
import net.modificationstation.stationapi.api.util.Identifier;

/**
 * AlwaysMoreItems integration (optional; loaded only through AMI's plugin entrypoint).
 * Shows every loaded ritual recipe, so new JSON recipes appear with no extra code.
 */
public class RunecastAmiPlugin implements ModPluginProvider {
    @Override public String getName() { return "Runecast"; }

    @Override public Identifier getId() { return Identifier.of("runecast:rituals"); }

    @Override
    public void register(ModRegistry registry) {
        int maxIngredients = RecipeRegistry.getAll().stream().mapToInt(r -> r.getIngredients().size()).max().orElse(1);
        registry.addRecipeCategories(new RitualRecipeCategory(maxIngredients));
        registry.addRecipeHandlers(new Handler());
        registry.addRecipes(RecipeRegistry.getAll());
    }

    @Override public void onAMIHelpersAvailable(AMIHelpers helpers) {}
    @Override public void onItemRegistryAvailable(ItemRegistry itemRegistry) {}
    @Override public void onRecipeRegistryAvailable(net.glasslauncher.mods.alwaysmoreitems.api.RecipeRegistry recipeRegistry) {}
    @Override public void updateBlacklist(AMIHelpers helpers) {}

    /** Rituals are read from the client's own recipe files, so nothing is synced from the server. */
    @Override public SyncableRecipe deserializeRecipe(NbtCompound nbt) { return null; }

    private static final class Handler implements RecipeHandler<EnchantRecipe> {
        @Override public Class<EnchantRecipe> getRecipeClass() { return EnchantRecipe.class; }
        @Override public String getRecipeCategoryUid() { return RitualRecipeCategory.UID; }
        @Override public RecipeWrapper getRecipeWrapper(EnchantRecipe recipe) { return new RitualRecipeWrapper(recipe); }
        @Override public boolean isRecipeValid(EnchantRecipe recipe) { return new RitualRecipeWrapper(recipe).isComplete(recipe); }
    }
}
