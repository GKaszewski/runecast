/** Item variants (meta) worth naming in the editor; mirrors docs/adding-enchantments.md. */
export const VARIANTS: Record<string, { meta: number; name: string }[]> = {
  'minecraft:dye': [
    'Ink sac', 'Rose red', 'Cactus green', 'Cocoa beans', 'Lapis lazuli', 'Purple dye', 'Cyan dye', 'Light gray dye',
    'Gray dye', 'Pink dye', 'Lime dye', 'Dandelion yellow', 'Light blue dye', 'Magenta dye', 'Orange dye', 'Bone meal',
  ].map((name, meta) => ({ meta, name })),
}
