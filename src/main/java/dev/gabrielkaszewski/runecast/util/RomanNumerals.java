package dev.gabrielkaszewski.runecast.util;

public final class RomanNumerals {
    private static final String[] NUMERALS = {"", "I", "II", "III", "IV", "V"};

    private RomanNumerals() {}

    /** Enchantment level as shown to players; falls back to digits beyond V. */
    public static String of(int level) {
        return level >= 1 && level < NUMERALS.length ? NUMERALS[level] : String.valueOf(level);
    }
}
