package dev.gabrielkaszewski.runecast.gametest.mixin;

import net.minecraft.entity.player.ServerPlayerEntity;
import net.minecraft.stat.Stat;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/** Lets the game test use a ServerPlayerEntity that has no network connection. */
@Mixin(ServerPlayerEntity.class)
public class ServerPlayerEntityMixin {
    @Inject(method = "increaseStat", at = @At("HEAD"), cancellable = true)
    private void runecastGametest$skipStatsWhenOffline(Stat stat, int amount, CallbackInfo ci) {
        if (((ServerPlayerEntity) (Object) this).networkHandler == null) ci.cancel();
    }
}
