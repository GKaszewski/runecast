package dev.gabrielkaszewski.runecast.mixin.client;

import com.llamalad7.mixinextras.injector.wrapmethod.WrapMethod;
import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import dev.gabrielkaszewski.runecast.client.GlintRenderer;
import net.minecraft.client.render.item.HeldItemRenderer;
import net.minecraft.entity.LivingEntity;
import net.minecraft.item.ItemStack;
import org.spongepowered.asm.mixin.Mixin;

/** First-person (and third-person) held item. Arsenic overwrites the body; wrapping still applies. */
@Mixin(HeldItemRenderer.class)
public class HeldItemRendererGlintMixin {
    @WrapMethod(method = "renderItem(Lnet/minecraft/entity/LivingEntity;Lnet/minecraft/item/ItemStack;)V")
    private void runecast$glint(LivingEntity entity, ItemStack stack, Operation<Void> original) {
        GlintRenderer.render(stack, GlintRenderer.HELD_SCALE, () -> original.call(entity, stack));
    }
}
