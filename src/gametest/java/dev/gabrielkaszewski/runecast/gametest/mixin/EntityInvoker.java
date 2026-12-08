package dev.gabrielkaszewski.runecast.gametest.mixin;

import net.minecraft.entity.Entity;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.gen.Invoker;

@Mixin(Entity.class)
public interface EntityInvoker {
    @Invoker("onLanding")
    void runecastGametest$onLanding(float distance);
}
