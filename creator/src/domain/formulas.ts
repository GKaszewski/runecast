import type { Attribute, Effect, Shape } from './types'

const num = (v: number) => String(Number(v.toFixed(2)))
const pct = (v: number) => `${Math.round(v * 100)}%`

type AttributeInfo = { label: string; readsFrom: string; defaultEffect: Effect; describe(value: number): string }

/** The attributes Runecast implements (CONTEXT.md, docs/adding-enchantments.md); defaults match its own files. */
export const ATTRIBUTES: Record<Attribute, AttributeInfo> = {
  attack_damage: {
    label: 'Attack damage', readsFrom: 'the held item (melee hits, rounded to whole hit points)',
    defaultEffect: { attribute: 'attack_damage', shape: 'additive_flat', perLevel: 0.5 },
    describe: v => `+${num(v)} damage`,
  },
  knockback_bonus: {
    label: 'Knockback', readsFrom: 'the held item (landed melee hits)',
    defaultEffect: { attribute: 'knockback_bonus', shape: 'additive_flat', perLevel: 0.5 },
    describe: v => `+${num(v)} knockback`,
  },
  mining_speed: {
    label: 'Mining speed', readsFrom: 'the held item and worn armour',
    defaultEffect: { attribute: 'mining_speed', shape: 'additive_multiplier', perLevel: 0.3 },
    describe: v => `×${num(v)} mining speed`,
  },
  fall_damage_reduction: {
    label: 'Fall damage reduction', readsFrom: 'boots',
    defaultEffect: { attribute: 'fall_damage_reduction', shape: 'reductive', perLevel: 0.2, cap: 0.8 },
    describe: v => `${pct(1 - v)} shorter falls`,
  },
  durability_skip_chance: {
    label: 'Unbreaking', readsFrom: 'the enchanted item itself',
    defaultEffect: { attribute: 'durability_skip_chance', shape: 'inverse_chance', denominator: 1 },
    describe: v => `${pct(1 - v)} chance to skip durability loss`,
  },
  loot_bonus: {
    label: 'Fortune (extra drops)', readsFrom: 'the held item (listed ores only)',
    defaultEffect: { attribute: 'loot_bonus', shape: 'additive_flat', perLevel: 1 },
    describe: v => `+${num(v)} drop rolls`,
  },
  reach_distance: {
    label: 'Reach', readsFrom: 'the held item (applied on the client)',
    defaultEffect: { attribute: 'reach_distance', shape: 'additive_flat', perLevel: 1 },
    describe: v => `+${num(v)} blocks reach`,
  },
}

export const SHAPES: Record<Shape, { label: string; params: ('perLevel' | 'cap' | 'denominator')[] }> = {
  additive_flat: { label: 'Flat bonus: per_level × L', params: ['perLevel'] },
  additive_multiplier: { label: 'Multiplier: 1 + per_level × L', params: ['perLevel'] },
  reductive: { label: 'Reduction: max(1 − per_level × L, 1 − cap)', params: ['perLevel', 'cap'] },
  inverse_chance: { label: 'Chance: 1 / (L + denominator)', params: ['denominator'] },
}

/** Same maths as Runecast's effect/Formula.java. */
export function evaluate(e: Effect, level: number): number {
  const per = e.perLevel ?? 0
  switch (e.shape) {
    case 'additive_flat': return per * level
    case 'additive_multiplier': return 1 + per * level
    case 'reductive': return Math.max(1 - per * level, 1 - (e.cap ?? 0))
    case 'inverse_chance': return 1 / (level + (e.denominator ?? 0))
  }
}

export function previewRows(e: Effect, maxLevel: number): { level: number; text: string }[] {
  return Array.from({ length: Math.max(0, maxLevel) }, (_, i) => ({
    level: i + 1,
    text: ATTRIBUTES[e.attribute].describe(evaluate(e, i + 1)),
  }))
}
