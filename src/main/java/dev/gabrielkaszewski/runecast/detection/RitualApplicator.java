package dev.gabrielkaszewski.runecast.detection;

import dev.gabrielkaszewski.runecast.nbt.EnchantmentNbt;
import dev.gabrielkaszewski.runecast.packet.EnchantParticlePacket;
import dev.gabrielkaszewski.runecast.recipe.EnchantIngredient;
import dev.gabrielkaszewski.runecast.recipe.EnchantRecipe;
import dev.gabrielkaszewski.runecast.util.ItemIds;
import net.minecraft.entity.ItemEntity;
import net.minecraft.item.ItemStack;
import net.minecraft.world.World;
import net.modificationstation.stationapi.api.network.packet.PacketHelper;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

public final class RitualApplicator {
    private RitualApplicator() {}

    public static void apply(World world, ItemEntity target, EnchantRecipe recipe) {
        ItemStack stack = target.stack;
        EnchantmentNbt.setEnchantment(stack, recipe.getEnchantmentId(), recipe.getToLevel());
        target.stack = stack;

        consumeIngredients(world, target, recipe.getIngredients());

        EnchantParticlePacket packet = new EnchantParticlePacket(target.x, target.y, target.z);
        PacketHelper.sendToAllTracking(target, packet);

        world.playSound(target.x, target.y, target.z, "random.orb", 1.0f, 1.0f);
    }

    private static void consumeIngredients(World world, ItemEntity target, List<EnchantIngredient> required) {
        List<ItemEntity> nearby = RitualCluster.collect(world, target).entities();
        // Exact-variant ingredients first, so an "any variant" slot can't eat the specific one.
        List<EnchantIngredient> ordered = new ArrayList<>(required);
        ordered.sort(Comparator.comparing(ing -> ing.getMeta() == null));
        for (EnchantIngredient ing : ordered) {
            int needed = ing.getCount();
            for (ItemEntity entity : nearby) {
                if (needed <= 0) break;
                if (entity.dead || !matches(ing, entity.stack)) continue;
                int consumed = Math.min(needed, entity.stack.count);
                entity.stack.count -= consumed;
                if (entity.stack.count <= 0) entity.dead = true;
                needed -= consumed;
            }
        }
    }

    private static boolean matches(EnchantIngredient ing, ItemStack stack) {
        return ing.getItemId().equals(ItemIds.resolve(stack))
            && (ing.getMeta() == null || ing.getMeta() == stack.getDamage());
    }

}
