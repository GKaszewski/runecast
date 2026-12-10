package dev.gabrielkaszewski.runecast.gametest;

import dev.gabrielkaszewski.runecast.gametest.mixin.EntityInvoker;
import dev.gabrielkaszewski.runecast.gametest.mixin.ServerPlayerEntityAccessor;
import dev.gabrielkaszewski.runecast.detection.RitualDetector;
import dev.gabrielkaszewski.runecast.effect.BonusOres;
import dev.gabrielkaszewski.runecast.effect.EffectRegistry;
import dev.gabrielkaszewski.runecast.nbt.EnchantmentNbt;
import dev.gabrielkaszewski.runecast.recipe.EnchantIngredient;
import dev.gabrielkaszewski.runecast.recipe.EnchantRecipe;
import dev.gabrielkaszewski.runecast.recipe.RecipeRegistry;
import net.minecraft.block.Block;
import net.minecraft.entity.ItemEntity;
import net.minecraft.entity.mob.ZombieEntity;
import net.minecraft.entity.player.ServerPlayerEntity;
import net.minecraft.item.Item;
import net.minecraft.item.ItemStack;
import net.minecraft.server.network.ServerPlayerInteractionManager;
import net.minecraft.util.math.BlockPos;
import net.minecraft.util.math.Box;
import net.minecraft.world.ServerWorld;
import net.minecraft.world.World;
import net.modificationstation.stationapi.api.entity.player.StationFlatteningPlayerInventory;
import net.modificationstation.stationapi.api.registry.BlockRegistry;
import net.modificationstation.stationapi.api.registry.ItemRegistry;
import net.modificationstation.stationapi.api.util.Identifier;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Function;

final class Scenarios {
    private static final String SHARPNESS = "runecast:sharpness";
    private static final String UNBREAKING = "runecast:unbreaking";
    private static final String FEATHER_FALLING = "runecast:feather_falling";
    private static final String EFFICIENCY = "runecast:efficiency";
    private static final String AQUA_AFFINITY = "runecast:aqua_affinity";
    private static final String KNOCKBACK = "runecast:knockback";
    private static final String FORTUNE = "runecast:fortune";
    private static final String REACH = "runecast:reach";
    private static final int LAPIS_META = 4;
    private static final int BONE_MEAL_META = 15;

    private Scenarios() {}

    static List<Scenario> all() {
        return List.of(
            instant("every recipe item id is registered", site -> {
                List<String> unknown = new ArrayList<>();
                for (EnchantRecipe recipe : RecipeRegistry.getAll()) {
                    for (String id : recipe.getTargets()) if (!registered(id)) unknown.add(id);
                    for (EnchantIngredient i : recipe.getIngredients()) if (!registered(i.getItemId())) unknown.add(i.getItemId());
                }
                return unknown.isEmpty() ? null : "unknown ids " + new java.util.TreeSet<>(unknown);
            }),
            instant("every fortune ore id is a registered block", site -> {
                List<String> unknown = BonusOres.getAll().stream()
                    .filter(id -> !BlockRegistry.INSTANCE.containsId(Identifier.of(id))).toList();
                return unknown.isEmpty() ? null : "unknown block ids " + unknown;
            }),
            instant("recipe add-ons load from other mods", site ->
                // gametest_addon.json lives in the runecast-gametest mod, not in runecast
                RitualDetector.isValidTarget("minecraft:golden_hoe") ? null : "golden hoe add-on recipe not loaded"),

            // ── Ritual: drop items, let the world tick, inspect the result ──
            ritual("sharpness 0->1 consumes ingredients", SHARPNESS,
                List.of(sword()), 0, List.of(new ItemStack(Item.FLINT, 2)), 1, 0),
            ritual("sharpness 1->2 needs the level-2 recipe", SHARPNESS,
                List.of(sword()), 1, List.of(new ItemStack(Item.FLINT, 4), new ItemStack(Item.IRON_INGOT, 1)), 2, 0),
            ritual("surplus ingredients are left on the ground", SHARPNESS,
                List.of(sword()), 0, List.of(new ItemStack(Item.FLINT, 5)), 1, 3),
            ritual("missing ingredient does nothing", SHARPNESS,
                List.of(sword()), 0, List.of(new ItemStack(Item.FLINT, 1)), 0, 1),
            ritual("two targets do nothing (ADR 0001)", SHARPNESS,
                List.of(sword(), sword()), 0, List.of(new ItemStack(Item.FLINT, 2)), 0, 2),
            ritual("aqua affinity takes lapis", AQUA_AFFINITY,
                List.of(new ItemStack(Item.IRON_HELMET, 1)), 0,
                List.of(new ItemStack(Item.DYE, 3, LAPIS_META), new ItemStack(Item.CLAY, 4)), 1, 0),
            ritual("aqua affinity rejects bone meal (ingredient meta)", AQUA_AFFINITY,
                List.of(new ItemStack(Item.IRON_HELMET, 1)), 0,
                List.of(new ItemStack(Item.DYE, 3, BONE_MEAL_META), new ItemStack(Item.CLAY, 4)), 0, 7),

            // ── Effects: drive the real mixin hooks, enchanted vs. unenchanted ──
            instant("unbreaking III skips most durability loss", site -> {
                int plain = wear(0), enchanted = wear(3);
                // pass chance 1/(3+1): expect ~100 of 400
                return plain == 400 && enchanted >= 40 && enchanted <= 170 ? null
                    : "wear plain " + plain + " (expected 400), enchanted " + enchanted + " (expected 40..170)";
            }),
            instant("sharpness V adds attack damage", site -> {
                int plain = hitZombie(site, SHARPNESS, 0).damage, enchanted = hitZombie(site, SHARPNESS, 5).damage;
                // additive_flat 0.5 * 5 = 2.5, rounded to 3 bonus
                return enchanted - plain == 3 ? null
                    : "zombie lost " + plain + " plain vs " + enchanted + " enchanted, expected +3";
            }),
            instant("knockback scales with level", site -> {
                double plain = hitZombie(site, KNOCKBACK, 0).speed;
                double one = hitZombie(site, KNOCKBACK, 1).speed, two = hitZombie(site, KNOCKBACK, 2).speed;
                // +0.5 horizontal speed per level on top of vanilla knockback
                return Math.abs(one - plain - 0.5) < 0.05 && Math.abs(two - plain - 1.0) < 0.05 ? null
                    : "horizontal speed plain " + plain + ", I " + one + ", II " + two;
            }),
            instant("feather falling IV cuts fall damage", site -> {
                int plain = fallDamage(site, 0), enchanted = fallDamage(site, 4);
                // distance 15 -> 15 * 0.2 = 3 -> no damage
                return plain > 0 && enchanted == 0 ? null
                    : "fall damage plain " + plain + ", enchanted " + enchanted + " (expected >0 and 0)";
            }),
            instant("efficiency V speeds up mining", site -> {
                float ratio = miningSpeed(site, EFFICIENCY, 5, false, false) / miningSpeed(site, null, 0, false, false);
                // additive_multiplier 1 + 0.3 * 5 = 2.5
                return Math.abs(ratio - 2.5f) < 0.01f ? null : "speed ratio " + ratio + ", expected 2.5";
            }),
            instant("aqua affinity on helmet speeds up underwater mining", site -> {
                float ratio = miningSpeed(site, AQUA_AFFINITY, 1, true, true) / miningSpeed(site, null, 0, true, true);
                return Math.abs(ratio - 5f) < 0.01f ? null : "speed ratio " + ratio + ", expected 5";
            }),
            instant("fortune II triples diamond ore drops", site -> {
                int plain = drops(site, Block.DIAMOND_ORE, 0, 0), enchanted = drops(site, Block.DIAMOND_ORE, 2, 3);
                return plain == 1 && enchanted == 3 ? null : "diamonds plain " + plain + ", fortune II " + enchanted;
            }),
            instant("fortune never multiplies re-placeable blocks", site -> {
                int enchanted = drops(site, Block.GOLD_BLOCK, 2, 0);
                return enchanted == 1 ? null : "gold blocks dropped " + enchanted + ", expected 1 (dupe!)";
            }),
            instant("reach II resolves to +2 blocks (data only; client hook untested)", site -> {
                float bonus = EffectRegistry.computeReachBonus(enchanted(Item.IRON_SWORD, REACH, 2));
                return Math.abs(bonus - 2f) < 0.001f ? null : "reach bonus " + bonus + ", expected 2";
            })
        );
    }

    // ── Scenario builders ────────────────────────────────────────────────────

    /**
     * Drops the targets and ingredients on a platform, then expects every target to end at
     * {@code expectedLevel} of {@code enchantment} and {@code expectedLeftover} ingredient items to remain.
     */
    private static Scenario ritual(String name, String enchantment, List<ItemStack> targets, int startLevel,
                                   List<ItemStack> ingredients, int expectedLevel, int expectedLeftover) {
        return new Scenario() {
            final List<ItemEntity> targetEntities = new ArrayList<>();
            final List<ItemEntity> ingredientEntities = new ArrayList<>();

            public String name() { return name; }

            public void setUp(Site site) {
                platform(site);
                for (ItemStack t : targets) {
                    if (startLevel > 0) EnchantmentNbt.setEnchantment(t, enchantment, startLevel);
                    targetEntities.add(drop(site, t));
                }
                for (ItemStack i : ingredients) ingredientEntities.add(drop(site, i));
            }

            public String check() {
                for (ItemEntity t : targetEntities) {
                    int level = EnchantmentNbt.getEnchantments(t.stack).getOrDefault(enchantment, 0);
                    if (level != expectedLevel) return "target level " + level + ", expected " + expectedLevel;
                }
                int leftover = 0;
                for (ItemEntity i : ingredientEntities) if (!i.dead) leftover += i.stack.count;
                if (leftover != expectedLeftover) return "ingredients left " + leftover + ", expected " + expectedLeftover;
                return null;
            }
        };
    }

    /** Runs {@code body} once at set-up time; its return value (null = pass) is the result. */
    private static Scenario instant(String name, Function<Scenario.Site, String> body) {
        return new Scenario() {
            String result;

            public String name() { return name; }

            public void setUp(Site site) {
                platform(site);
                result = body.apply(site);
            }

            public String check() { return result; }
        };
    }

    // ── Measurements ─────────────────────────────────────────────────────────

    private static int wear(int unbreakingLevel) {
        ItemStack pick = enchanted(Item.DIAMOND_PICKAXE, UNBREAKING, unbreakingLevel);
        for (int i = 0; i < 400; i++) pick.damage(1, null);
        return pick.getDamage();
    }

    private record Hit(int damage, double speed) {}

    /** One melee hit from a fresh player holding an enchanted wooden sword, on a fresh zombie one block away. */
    private static Hit hitZombie(Scenario.Site site, String enchantment, int level) {
        ServerPlayerEntity player = player(site);
        player.inventory.main[player.inventory.selectedSlot] = enchanted(Item.WOODEN_SWORD, enchantment, level);
        ZombieEntity zombie = new ZombieEntity(site.world());
        zombie.setPosition(site.x() + 1.5, site.y() + 1, site.z() + 0.5);
        site.world().spawnEntity(zombie);
        int before = zombie.health;
        player.attack(zombie);
        Hit hit = new Hit(before - zombie.health, Math.hypot(zombie.velocityX, zombie.velocityZ));
        zombie.markDead();
        return hit;
    }

    /**
     * Breaks {@code block} via Block.afterBreak (the hooked vanilla path) with a fortune-enchanted
     * pickaxe, at a column offset so measurements don't mix, and counts the dropped items.
     */
    private static int drops(Scenario.Site site, Block block, int fortuneLevel, int column) {
        ServerPlayerEntity player = player(site);
        player.inventory.main[player.inventory.selectedSlot] = enchanted(Item.DIAMOND_PICKAXE, FORTUNE, fortuneLevel);
        int x = site.x() + column, y = site.y() + 2, z = site.z();
        block.afterBreak(site.world(), player, x, y, z, 0);
        int count = 0;
        for (Object o : site.world().collectEntitiesByClass(ItemEntity.class,
                Box.createCached(x - 0.5, y - 0.5, z - 0.5, x + 1.5, y + 1.5, z + 1.5))) {
            ItemEntity item = (ItemEntity) o;
            count += item.stack.count;
            item.markDead();
        }
        return count;
    }

    private static boolean registered(String id) {
        return ItemRegistry.INSTANCE.containsId(Identifier.of(id));
    }

    private static int fallDamage(Scenario.Site site, int featherFallingLevel) {
        ServerPlayerEntity player = player(site);
        player.inventory.armor[0] = enchanted(Item.LEATHER_BOOTS, FEATHER_FALLING, featherFallingLevel);
        int before = player.health;
        ((EntityInvoker) player).runecastGametest$onLanding(15f);
        return before - player.health;
    }

    /**
     * Breaking speed of a held diamond pickaxe on stone. The enchantment goes on the pickaxe,
     * or on a worn helmet when {@code onHelmet}; {@code underwater} submerges the player first.
     */
    private static float miningSpeed(Scenario.Site site, String enchantment, int level,
                                     boolean onHelmet, boolean underwater) {
        ServerPlayerEntity player = player(site);
        if (underwater) {
            for (int dy = 1; dy <= 3; dy++) site.world().setBlock(site.x(), site.y() + dy, site.z(), Block.WATER.id);
        }
        ItemStack pick = new ItemStack(Item.DIAMOND_PICKAXE, 1);
        ItemStack helmet = new ItemStack(Item.IRON_HELMET, 1);
        if (enchantment != null) EnchantmentNbt.setEnchantment(onHelmet ? helmet : pick, enchantment, level);
        player.inventory.main[player.inventory.selectedSlot] = pick;
        player.inventory.armor[3] = helmet;
        if (underwater) {
            player.baseTick(); // refreshes the cached submerged flag an untracked player never updates
            if (!player.isSubmergedInWater()) throw new IllegalStateException("player not submerged");
        }
        return ((StationFlatteningPlayerInventory) player.inventory).getBlockBreakingSpeed(
            site.world(), new BlockPos(site.x(), site.y(), site.z()), Block.STONE.getDefaultState());
    }

    // ── Fixtures ─────────────────────────────────────────────────────────────

    private static ItemStack sword() {
        return new ItemStack(Item.WOODEN_SWORD, 1);
    }

    private static ItemStack enchanted(Item item, String enchantment, int level) {
        ItemStack stack = new ItemStack(item, 1);
        if (level > 0) EnchantmentNbt.setEnchantment(stack, enchantment, level);
        return stack;
    }

    /** A player that exists only server-side: not spawned, no network connection. */
    private static ServerPlayerEntity player(Scenario.Site site) {
        ServerWorld world = (ServerWorld) site.world();
        ServerPlayerEntity player = new ServerPlayerEntity(
            site.server(), world, "runecast_test", new ServerPlayerInteractionManager(world));
        player.setPosition(site.x() + 0.5, site.y() + 1, site.z() + 0.5);
        ((ServerPlayerEntityAccessor) player).runecastGametest$setJoinInvulnerabilityTicks(0);
        return player;
    }

    private static void platform(Scenario.Site site) {
        for (int dx = -1; dx <= 1; dx++)
            for (int dz = -1; dz <= 1; dz++)
                site.world().setBlock(site.x() + dx, site.y(), site.z() + dz, Block.STONE.id);
    }

    private static ItemEntity drop(Scenario.Site site, ItemStack stack) {
        ItemEntity e = new ItemEntity(site.world(), site.x() + 0.5, site.y() + 1.1, site.z() + 0.5, stack);
        e.velocityX = 0;
        e.velocityY = 0;
        e.velocityZ = 0;
        site.world().spawnEntity(e);
        return e;
    }
}
