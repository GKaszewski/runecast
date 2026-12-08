package dev.gabrielkaszewski.runecast.mixin;

import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import com.llamalad7.mixinextras.injector.wrapoperation.WrapOperation;
import dev.gabrielkaszewski.runecast.effect.EffectRegistry;
import dev.gabrielkaszewski.runecast.effect.KnockbackApplicator;
import net.minecraft.entity.Entity;
import net.minecraft.entity.LivingEntity;
import net.minecraft.entity.player.PlayerEntity;
import net.minecraft.item.ItemStack;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;

@Mixin(PlayerEntity.class)
public class LivingEntityAttackMixin {
    /**
     * Folds the enchantment bonus into vanilla's own hit, so it respects invulnerability frames;
     * a separate second hit would always be swallowed by the hurtTime the first one sets.
     */
    @WrapOperation(
        method = "attack",
        at = @At(value = "INVOKE", target = "Lnet/minecraft/entity/Entity;damage(Lnet/minecraft/entity/Entity;I)Z")
    )
    private boolean runecast$enchantedHit(Entity target, Entity attacker, int amount, Operation<Boolean> original) {
        if (!(target instanceof LivingEntity)) return original.call(target, attacker, amount);
        PlayerEntity self = (PlayerEntity) (Object) this;
        ItemStack held = self.inventory.getSelectedItem();
        boolean hit = original.call(target, attacker, amount + EffectRegistry.attackDamageBonus(held));
        if (hit) KnockbackApplicator.push(target, self, EffectRegistry.knockbackBonus(held));
        return hit;
    }
}
