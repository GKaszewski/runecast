package dev.gabrielkaszewski.runecast.mixin.client;

import com.llamalad7.mixinextras.injector.wrapmethod.WrapMethod;
import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import dev.gabrielkaszewski.runecast.client.GlintRenderer;
import net.minecraft.client.font.TextRenderer;
import net.minecraft.client.render.item.ItemRenderer;
import net.minecraft.client.texture.TextureManager;
import net.minecraft.item.ItemStack;
import org.spongepowered.asm.mixin.Mixin;

/** Inventory slots and hotbar. WrapMethod, because Arsenic cancels this method at HEAD. */
@Mixin(ItemRenderer.class)
public class ItemRendererGlintMixin {
    @WrapMethod(method = "renderGuiItem(Lnet/minecraft/client/font/TextRenderer;Lnet/minecraft/client/texture/TextureManager;Lnet/minecraft/item/ItemStack;II)V")
    private void runecast$glint(TextRenderer text, TextureManager textures, ItemStack stack, int x, int y,
                                Operation<Void> original) {
        GlintRenderer.render(stack, GlintRenderer.GUI_SCALE, () -> original.call(text, textures, stack, x, y));
    }
}
