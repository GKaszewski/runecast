package dev.gabrielkaszewski.runecast.gametest.mixin;

import dev.gabrielkaszewski.runecast.gametest.GameTestRunner;
import net.minecraft.server.MinecraftServer;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(MinecraftServer.class)
public class MinecraftServerMixin {
    @Inject(method = "tick", at = @At("TAIL"))
    private void runecastGametest$onTick(CallbackInfo ci) {
        GameTestRunner.onServerTick((MinecraftServer) (Object) this);
    }
}
