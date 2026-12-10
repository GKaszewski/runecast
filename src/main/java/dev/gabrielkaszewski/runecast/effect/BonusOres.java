package dev.gabrielkaszewski.runecast.effect;

import com.google.gson.Gson;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;

import java.util.*;

/**
 * Blocks that {@code loot_bonus} may multiply (ADR 0003), loaded from {@code data/runecast/fortune_ores/*.json}
 * in any mod: {@code {"blocks": ["minecraft:coal_ore", ...]}}. Only list blocks that drop an item which cannot
 * be placed back as the same block, or Fortune becomes an item dupe.
 */
public final class BonusOres {
    public static final String DATA_DIR = "data/runecast/fortune_ores";
    private static final Gson GSON = new Gson();
    private static final Set<String> IDS = new LinkedHashSet<>();

    private BonusOres() {}

    public static void load(List<String> jsons) {
        IDS.clear();
        for (String json : jsons) {
            for (JsonElement id : GSON.fromJson(json, JsonObject.class).getAsJsonArray("blocks")) {
                IDS.add(id.getAsString());
            }
        }
    }

    public static boolean contains(String blockId) {
        return blockId != null && IDS.contains(blockId);
    }

    public static Set<String> getAll() {
        return Collections.unmodifiableSet(IDS);
    }
}
