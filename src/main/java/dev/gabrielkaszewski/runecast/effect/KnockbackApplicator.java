package dev.gabrielkaszewski.runecast.effect;

import net.minecraft.entity.Entity;

@FunctionalInterface
public interface KnockbackApplicator {
    String ATTRIBUTE_ID = "knockback_bonus";
    KnockbackApplicator DEFAULT = fv -> fv;
    /** Horizontal speed added per point of knockback strength. */
    double PUSH_PER_STRENGTH = 0.5;
    double LIFT = 0.1;

    /** @param formulaValue result of Formula.evaluate(level); return knockback strength (rounded by caller) */
    float apply(float formulaValue);

    /**
     * Pushes {@code target} away from {@code attacker}, scaled by strength. Vanilla's
     * LivingEntity.applyKnockback ignores its strength argument, so it can't express levels.
     */
    static void push(Entity target, Entity attacker, int strength) {
        double dx = target.x - attacker.x;
        double dz = target.z - attacker.z;
        double dist = Math.sqrt(dx * dx + dz * dz);
        if (strength <= 0 || dist < 1.0E-4) return;
        target.velocityX += dx / dist * strength * PUSH_PER_STRENGTH;
        target.velocityZ += dz / dist * strength * PUSH_PER_STRENGTH;
        target.velocityY += LIFT;
    }
}
