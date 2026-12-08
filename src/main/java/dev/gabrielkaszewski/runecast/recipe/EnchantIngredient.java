package dev.gabrielkaszewski.runecast.recipe;

import lombok.Data;

@Data
public class EnchantIngredient {
    private final String itemId;
    /** Required item metadata (e.g. dye colour), or null to accept any variant. */
    private final Integer meta;
    private final int count;

    public EnchantIngredient(String itemId, Integer meta, int count) {
        this.itemId = itemId;
        this.meta = meta;
        this.count = count;
    }

    public EnchantIngredient(String itemId, int count) {
        this(itemId, null, count);
    }

    /** Key this ingredient is counted under in a ritual cluster's item counts. */
    public String matchKey() {
        return meta == null ? itemId : key(itemId, meta);
    }

    /** Count key for one specific variant of an item; clusters count every stack under this and its plain id. */
    public static String key(String itemId, int meta) {
        return itemId + "@" + meta;
    }
}
