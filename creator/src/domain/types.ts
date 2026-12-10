export type Attribute =
  | 'attack_damage'
  | 'knockback_bonus'
  | 'mining_speed'
  | 'fall_damage_reduction'
  | 'durability_skip_chance'
  | 'loot_bonus'
  | 'reach_distance'
export type Shape = 'additive_flat' | 'additive_multiplier' | 'reductive' | 'inverse_chance'
export type Effect = { attribute: Attribute; shape: Shape; perLevel?: number; cap?: number; denominator?: number }
export type Ingredient = { item: string; meta?: number; count: number }
export type Recipe = { fromLevel: number; toLevel: number; targets: string[]; ingredients: Ingredient[] }
/** Recipes the modder adds to one of Runecast's own enchantments. */
export type Addon = { enchantment: string; recipes: Recipe[] }
export type NewEnchantment = {
  enchantment: string
  displayName: string
  maxLevel: number
  effects: Effect[]
  recipes: Recipe[]
}
export type Project = { modId: string; addons: Addon[]; newEnchantments: NewEnchantment[]; fortuneOres: string[] }

export type RunecastEnchantment = {
  enchantment: string
  displayName: string
  maxLevel: number
  effects: (Effect | { custom: string })[]
  recipes: Recipe[]
}
export type RunecastData = { version: string; enchantments: RunecastEnchantment[]; fortuneOres: string[] }
export type VanillaIds = { items: string[]; blocks: string[] }

/** `path` points at the offending field, e.g. "addons.0.recipes.1.toLevel". */
export type Issue = { severity: 'error' | 'warning'; message: string; path: string }

export const emptyProject: Project = { modId: '', addons: [], newEnchantments: [], fortuneOres: [] }
