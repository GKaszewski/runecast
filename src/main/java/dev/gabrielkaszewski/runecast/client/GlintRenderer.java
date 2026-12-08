package dev.gabrielkaszewski.runecast.client;

import dev.gabrielkaszewski.runecast.nbt.EnchantmentNbt;
import net.fabricmc.api.EnvType;
import net.fabricmc.api.Environment;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.Minecraft;
import net.minecraft.item.ItemStack;
import org.lwjgl.BufferUtils;
import org.lwjgl.opengl.GL11;
import org.lwjgl.opengl.GL13;

import java.nio.FloatBuffer;

/**
 * Enchantment glint for Beta, which has none. Instead of re-drawing item geometry (Arsenic owns it),
 * the glint is added on a second texture unit while the item draws: texture coordinates are
 * generated from object space and scrolled over time, and the result is added to the item colour.
 */
@Environment(EnvType.CLIENT)
public final class GlintRenderer {
    /** GUI items are drawn in pixel coordinates: one glint tile spans two slots. */
    public static final float GUI_SCALE = 1f / 32f;
    /** Held items are drawn in block units. */
    public static final float HELD_SCALE = 1f / 2f;

    private static final String TEXTURE = "%blur%/assets/runecast/stationapi/textures/misc/glint.png";
    private static final long SCROLL_PERIOD_MS = 3000;
    private static final FloatBuffer PLANE = BufferUtils.createFloatBuffer(4);

    private GlintRenderer() {}

    public static boolean hasGlint(ItemStack stack) {
        return stack != null && !EnchantmentNbt.getEnchantments(stack).isEmpty();
    }

    /** Draws {@code draw} with glint when {@code stack} is enchanted; always restores GL state. */
    public static void render(ItemStack stack, float scale, Runnable draw) {
        if (!hasGlint(stack)) {
            draw.run();
            return;
        }
        begin(scale);
        try {
            draw.run();
        } finally {
            end();
        }
    }

    private static void begin(float scale) {
        Minecraft mc = (Minecraft) FabricLoader.getInstance().getGameInstance();
        int texture = mc.textureManager.getTextureId(TEXTURE);

        GL13.glActiveTexture(GL13.GL_TEXTURE1);
        GL11.glEnable(GL11.GL_TEXTURE_2D);
        GL11.glBindTexture(GL11.GL_TEXTURE_2D, texture);
        GL11.glTexEnvi(GL11.GL_TEXTURE_ENV, GL11.GL_TEXTURE_ENV_MODE, GL11.GL_ADD);

        genCoord(GL11.GL_S, GL11.GL_TEXTURE_GEN_S, scale, scale);
        genCoord(GL11.GL_T, GL11.GL_TEXTURE_GEN_T, -scale, scale);

        float scroll = (System.currentTimeMillis() % SCROLL_PERIOD_MS) / (float) SCROLL_PERIOD_MS;
        GL11.glMatrixMode(GL11.GL_TEXTURE);
        GL11.glLoadIdentity();
        GL11.glTranslatef(scroll, 0f, 0f);
        GL11.glMatrixMode(GL11.GL_MODELVIEW);

        GL13.glActiveTexture(GL13.GL_TEXTURE0);
    }

    private static void genCoord(int coord, int genFlag, float xWeight, float yWeight) {
        PLANE.clear();
        PLANE.put(xWeight).put(yWeight).put(0f).put(0f).flip();
        GL11.glTexGeni(coord, GL11.GL_TEXTURE_GEN_MODE, GL11.GL_OBJECT_LINEAR);
        GL11.glTexGen(coord, GL11.GL_OBJECT_PLANE, PLANE);
        GL11.glEnable(genFlag);
    }

    private static void end() {
        GL13.glActiveTexture(GL13.GL_TEXTURE1);
        GL11.glMatrixMode(GL11.GL_TEXTURE);
        GL11.glLoadIdentity();
        GL11.glMatrixMode(GL11.GL_MODELVIEW);
        GL11.glDisable(GL11.GL_TEXTURE_GEN_S);
        GL11.glDisable(GL11.GL_TEXTURE_GEN_T);
        GL11.glTexEnvi(GL11.GL_TEXTURE_ENV, GL11.GL_TEXTURE_ENV_MODE, GL11.GL_MODULATE);
        GL11.glDisable(GL11.GL_TEXTURE_2D);
        GL13.glActiveTexture(GL13.GL_TEXTURE0);
    }
}
