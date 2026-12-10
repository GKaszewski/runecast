import { describe, expect, test } from 'bun:test'
import { runecastData, vanillaIds } from './data'
import type { Issue, Project, Recipe } from './types'
import { normalizeId, validate } from './validate'

const PICK = 'modernstructures:silver_pickaxe'
const recipe = (over: Partial<Recipe> = {}): Recipe => ({
  fromLevel: 0, toLevel: 1, targets: [PICK],
  ingredients: [{ item: 'minecraft:dye', meta: 4, count: 8 }, { item: 'minecraft:gold_ingot', count: 4 }],
  ...over,
})
const base = (over: Partial<Project> = {}): Project => ({
  modId: 'modernstructures',
  addons: [{ enchantment: 'runecast:fortune', recipes: [recipe(), recipe({ fromLevel: 1, toLevel: 2 })] }],
  newEnchantments: [], fortuneOres: [], ...over,
})
const run = (p: Project) => validate(p, runecastData, vanillaIds)
const errors = (p: Project) => run(p).filter(i => i.severity === 'error')
const has = (issues: Issue[], severity: Issue['severity'], path: string) =>
  issues.some(i => i.severity === severity && i.path === path)
const addon = (...recipes: Recipe[]) => base({ addons: [{ enchantment: 'runecast:fortune', recipes }] })
const edge = (over = {}) => ({
  enchantment: 'modernstructures:edge', displayName: 'Edge', maxLevel: 2,
  effects: [{ attribute: 'attack_damage' as const, shape: 'additive_flat' as const, perLevel: 1 }],
  recipes: [recipe({ targets: ['modernstructures:silver_sword'] }), recipe({ fromLevel: 1, toLevel: 2, targets: ['modernstructures:silver_sword'] })],
  ...over,
})

test('a sensible project has no issues', () => {
  expect(run(base())).toEqual([])
})

describe('errors', () => {
  test('mod id', () => {
    expect(has(run(base({ modId: '' })), 'error', 'modId')).toBe(true)
    expect(has(run(base({ modId: 'Modern Structures' })), 'error', 'modId')).toBe(true)
  })
  test('malformed ids, including capitals', () => {
    expect(has(run(addon(recipe({ targets: ['Modernstructures:Silver_Pickaxe'] }))), 'error', 'addons.0.recipes.0.targets.0')).toBe(true)
    expect(has(run(addon(recipe({ ingredients: [{ item: 'flint', count: 1 }] }))), 'error', 'addons.0.recipes.0.ingredients.0.item')).toBe(true)
    expect(has(run(base({ fortuneOres: ['tin ore'] })), 'error', 'fortuneOres.0')).toBe(true)
  })
  test('levels must go up and stay within max', () => {
    expect(has(run(addon(recipe({ fromLevel: 1, toLevel: 1 }))), 'error', 'addons.0.recipes.0.toLevel')).toBe(true)
    expect(has(run(addon(recipe({ fromLevel: 1, toLevel: 3 }))), 'error', 'addons.0.recipes.0.toLevel')).toBe(true)
    expect(has(run(addon(recipe({ fromLevel: -1, toLevel: 1 }))), 'error', 'addons.0.recipes.0.fromLevel')).toBe(true)
  })
  test('cleared number fields', () => {
    expect(has(run(addon(recipe({ toLevel: NaN }))), 'error', 'addons.0.recipes.0.toLevel')).toBe(true)
    const nanCount = recipe({ ingredients: [{ item: 'minecraft:flint', count: NaN }] })
    expect(has(run(addon(nanCount)), 'error', 'addons.0.recipes.0.ingredients.0.count')).toBe(true)
    const zero = recipe({ ingredients: [{ item: 'minecraft:flint', count: 0 }] })
    expect(has(run(addon(zero)), 'error', 'addons.0.recipes.0.ingredients.0.count')).toBe(true)
    const badMeta = recipe({ ingredients: [{ item: 'minecraft:dye', meta: 1.5, count: 1 }] })
    expect(has(run(addon(badMeta)), 'error', 'addons.0.recipes.0.ingredients.0.meta')).toBe(true)
  })
  test('empty targets or ingredients', () => {
    expect(has(run(addon(recipe({ targets: [] }))), 'error', 'addons.0.recipes.0.targets')).toBe(true)
    expect(has(run(addon(recipe({ ingredients: [] }))), 'error', 'addons.0.recipes.0.ingredients')).toBe(true)
  })
  test('a target used as an ingredient anywhere', () => {
    // Runecast's own recipes use diamonds as an ingredient
    expect(has(run(addon(recipe({ targets: ['minecraft:diamond'] }))), 'error', 'addons.0.recipes.0.targets.0')).toBe(true)
    // Runecast's own targets
    const sword = recipe({ ingredients: [{ item: 'minecraft:iron_sword', count: 1 }] })
    expect(has(run(addon(sword)), 'error', 'addons.0.recipes.0.ingredients.0.item')).toBe(true)
    // within the project
    const own = addon(recipe(), recipe({ fromLevel: 1, toLevel: 2, ingredients: [{ item: PICK, count: 1 }] }))
    expect(has(run(own), 'error', 'addons.0.recipes.1.ingredients.0.item')).toBe(true)
  })
  test('new enchantment id and max level', () => {
    expect(has(run(base({ newEnchantments: [edge({ enchantment: 'runecast:sharpness' })] })), 'error', 'newEnchantments.0.enchantment')).toBe(true)
    expect(has(run(base({ newEnchantments: [edge(), edge()] })), 'error', 'newEnchantments.1.enchantment')).toBe(true)
    expect(has(run(base({ newEnchantments: [edge({ enchantment: 'Edge' })] })), 'error', 'newEnchantments.0.enchantment')).toBe(true)
    expect(has(run(base({ newEnchantments: [edge({ maxLevel: 11 })] })), 'error', 'newEnchantments.0.maxLevel')).toBe(true)
    expect(has(run(base({ newEnchantments: [edge({ maxLevel: 0 })] })), 'error', 'newEnchantments.0.maxLevel')).toBe(true)
    const tooHigh = edge({ recipes: [recipe({ fromLevel: 2, toLevel: 3, targets: ['modernstructures:silver_sword'] })] })
    expect(has(run(base({ newEnchantments: [tooHigh] })), 'error', 'newEnchantments.0.recipes.0.toLevel')).toBe(true)
  })
  test('effect parameters must be numbers', () => {
    const bad = edge({ effects: [{ attribute: 'attack_damage', shape: 'additive_flat', perLevel: NaN }] })
    expect(has(run(base({ newEnchantments: [bad] })), 'error', 'newEnchantments.0.effects.0.perLevel')).toBe(true)
  })
  test('addon for an unknown or duplicated Runecast enchantment', () => {
    expect(has(run(base({ addons: [{ enchantment: 'runecast:nope', recipes: [recipe()] }] })), 'error', 'addons.0.enchantment')).toBe(true)
    const twice = base({ addons: [{ enchantment: 'runecast:fortune', recipes: [] }, { enchantment: 'runecast:fortune', recipes: [] }] })
    expect(has(run(twice), 'error', 'addons.1.enchantment')).toBe(true)
  })
})

describe('warnings', () => {
  test('new enchantment without effects', () => {
    const issues = run(base({ newEnchantments: [edge({ effects: [] })] }))
    expect(has(issues, 'warning', 'newEnchantments.0.effects')).toBe(true)
    expect(issues.filter(i => i.severity === 'error')).toEqual([])
  })
  test('level gap for a target', () => {
    const issues = run(addon(recipe({ fromLevel: 1, toLevel: 2 })))
    expect(has(issues, 'warning', 'addons.0.recipes')).toBe(true)
    expect(issues.find(i => i.path === 'addons.0.recipes')!.message).toContain('level 1')
  })
  test('same target and level as a Runecast recipe', () => {
    const issues = run(addon(recipe({ targets: ['minecraft:iron_pickaxe'] })))
    const w = issues.find(i => i.path === 'addons.0.recipes.0.targets.0')!
    expect(w.severity).toBe('warning')
    expect(w.message).toContain("Runecast's wins")
  })
  test('unknown vanilla ids and already-listed ores', () => {
    expect(has(run(addon(recipe({ ingredients: [{ item: 'minecraft:flintt', count: 1 }] }))), 'warning', 'addons.0.recipes.0.ingredients.0.item')).toBe(true)
    expect(has(run(base({ fortuneOres: ['minecraft:coal_ore'] })), 'warning', 'fortuneOres.0')).toBe(true)
    expect(has(run(base({ fortuneOres: ['minecraft:coal_oar'] })), 'warning', 'fortuneOres.0')).toBe(true)
  })
})

test('normalizeId trims pasted whitespace', () => {
  expect(normalizeId('  modernstructures:silver_pickaxe \n')).toBe(PICK)
})

test('errors list is empty for the valid example', () => {
  expect(errors(base())).toEqual([])
})

test('two enchantments that would share a file name', () => {
  const clash = base({ newEnchantments: [edge({ enchantment: 'othermod:fortune' })] })
  expect(has(run(clash), 'error', 'newEnchantments.0.enchantment')).toBe(true)
})

test('new enchantment id path must be a plain name (Runecast only reads one folder level)', () => {
  for (const id of ['modernstructures:a/b', 'modernstructures:../../x', 'modernstructures:a.b']) {
    expect(has(run(base({ newEnchantments: [edge({ enchantment: id })] })), 'error', 'newEnchantments.0.enchantment')).toBe(true)
  }
})
