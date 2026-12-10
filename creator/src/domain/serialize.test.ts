import { expect, test } from 'bun:test'
import { unzipSync, strFromU8 } from 'fflate'
import { buildZip, fileNameFor, toFiles } from './serialize'
import type { Project } from './types'

const project: Project = {
  modId: 'modernstructures',
  addons: [{
    enchantment: 'runecast:fortune',
    recipes: [{
      fromLevel: 0, toLevel: 1, targets: ['modernstructures:silver_pickaxe'],
      ingredients: [{ item: 'minecraft:dye', meta: 4, count: 8 }, { item: 'minecraft:gold_ingot', count: 4 }],
    }],
  }],
  newEnchantments: [{
    enchantment: 'modernstructures:edge', displayName: 'Edge', maxLevel: 2,
    effects: [
      { attribute: 'attack_damage', shape: 'additive_flat', perLevel: 1 },
      { attribute: 'fall_damage_reduction', shape: 'reductive', perLevel: 0.2, cap: 0.8 },
      { attribute: 'durability_skip_chance', shape: 'inverse_chance', denominator: 1 },
    ],
    recipes: [{ fromLevel: 0, toLevel: 1, targets: ['modernstructures:silver_sword'], ingredients: [{ item: 'minecraft:flint', count: 2 }] }],
  }],
  fortuneOres: ['modernstructures:tin_ore'],
}

const byPath = (p: Project) => Object.fromEntries(toFiles(p).map(f => [f.path, f.content]))

test('file name uses mod id and enchantment path', () => {
  expect(fileNameFor('modernstructures', 'runecast:fortune')).toBe('data/runecast/enchant_recipes/modernstructures_fortune.json')
})

test('addon file holds only enchantment and recipes, Runecast field names', () => {
  const text = byPath(project)['data/runecast/enchant_recipes/modernstructures_fortune.json']
  const json = JSON.parse(text)
  expect(Object.keys(json)).toEqual(['enchantment', 'recipes'])
  expect(json.recipes[0]).toEqual({
    from_level: 0, to_level: 1, targets: ['modernstructures:silver_pickaxe'],
    ingredients: [{ item: 'minecraft:dye', meta: 4, count: 8 }, { item: 'minecraft:gold_ingot', count: 4 }],
  })
  expect(Object.keys(json.recipes[0].ingredients[1])).toEqual(['item', 'count'])
  expect(text.endsWith('}\n')).toBe(true)
  expect(text.split('\n')[1].startsWith('  "enchantment"')).toBe(true)
})

test('new enchantment file has full definition in Runecast key order', () => {
  const json = JSON.parse(byPath(project)['data/runecast/enchant_recipes/modernstructures_edge.json'])
  expect(Object.keys(json)).toEqual(['display_name', 'enchantment', 'max_level', 'effects', 'recipes'])
  expect(json.effects).toEqual([
    { attribute: 'attack_damage', shape: 'additive_flat', per_level: 1 },
    { attribute: 'fall_damage_reduction', shape: 'reductive', per_level: 0.2, cap: 0.8 },
    { attribute: 'durability_skip_chance', shape: 'inverse_chance', denominator: 1 },
  ])
})

test('ores file and readme', () => {
  const files = byPath(project)
  expect(JSON.parse(files['data/runecast/fortune_ores/modernstructures.json'])).toEqual({ blocks: ['modernstructures:tin_ore'] })
  expect(files['README.txt']).toContain('src/main/resources')
})

test('empty parts produce no files', () => {
  expect(toFiles({ ...project, addons: [], newEnchantments: [], fortuneOres: [] })).toEqual([])
  expect(Object.keys(byPath({ ...project, fortuneOres: [] })).some(p => p.includes('fortune_ores'))).toBe(false)
})

test('zip contains every file', () => {
  const files = toFiles(project)
  const unzipped = unzipSync(buildZip(files))
  expect(Object.keys(unzipped).sort()).toEqual(files.map(f => f.path).sort())
  expect(strFromU8(unzipped['README.txt'])).toBe(files.find(f => f.path === 'README.txt')!.content)
})
