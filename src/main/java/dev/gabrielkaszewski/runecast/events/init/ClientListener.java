package dev.gabrielkaszewski.runecast.events.init;

import dev.gabrielkaszewski.runecast.nbt.EnchantmentNbt;
import dev.gabrielkaszewski.runecast.recipe.RecipeRegistry;
import dev.gabrielkaszewski.runecast.util.RomanNumerals;
import net.mine_diver.unsafeevents.listener.EventListener;
import net.modificationstation.stationapi.api.client.event.gui.screen.container.TooltipBuildEvent;
import net.modificationstation.stationapi.api.mod.entrypoint.EntrypointManager;
import net.modificationstation.stationapi.api.util.Namespace;

import java.lang.invoke.MethodHandles;
import java.util.Map;

public class ClientListener {
    static {
        EntrypointManager.registerLookup(MethodHandles.lookup());
    }

    @SuppressWarnings("UnstableApiUsage")
    public static final Namespace NAMESPACE = Namespace.resolve();

    @EventListener
    private static void onTooltipBuild(TooltipBuildEvent event) {
        Map<String, Integer> enchantments = EnchantmentNbt.getEnchantments(event.itemStack);
        for (Map.Entry<String, Integer> e : enchantments.entrySet()) {
            String name = RecipeRegistry.getDisplayName(e.getKey());
            if (name == null) name = e.getKey();
            event.add("§9" + name + " " + RomanNumerals.of(e.getValue()));
        }
    }
}
