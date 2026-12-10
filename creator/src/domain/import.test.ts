import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runecastData } from './data'
import { importFiles } from './import'
import { buildZip, toFiles } from './serialize'
import type { Project } from './types'

const project: Project = {
  modId: 'modernstructures',
  addons: [{
    enchantment: 'runecast:fortune',
    recipes: [{ fromLevel: 0, toLevel: 1, targets: ['modernstructures:silver_pickaxe'],
      ingredients: [{ item: 'minecraft:dye', meta: 4, count: 8 }, { item: 'minecraft:gold_ingot', count: 4 }] }],
  }],
  newEnchantments: [{
    enchantment: 'modernstructures:edge', displayName: 'Edge', maxLevel: 2,
    effects: [{ attribute: 'attack_damage', shape: 'additive_flat', perLevel: 1 }],
    recipes: [{ fromLevel: 0, toLevel: 1, targets: ['modernstructures:silver_sword'], ingredients: [{ item: 'minecraft:flint', count: 2 }] }],
  }],
  fortuneOres: ['modernstructures:tin_ore', 'modernstructures:silver_ore'],
}

test('a downloaded zip imports back to the same project', () => {
  const result = importFiles([{ name: 'modernstructures-runecast.zip', data: buildZip(toFiles(project)) }], runecastData)
  expect(result.project).toEqual(project)
  expect(result.warnings).toEqual([])
})

const fixtures = join(import.meta.dir, '../../fixtures')
const fixtureFiles = (dir: string) => readdirSync(join(fixtures, dir)).filter(f => f !== 'expected.json')
  .map(f => ({ name: f, data: readFileSync(join(fixtures, dir, f), 'utf8') }))

test('every fixture imports', () => {
  for (const dir of readdirSync(fixtures)) expect(() => importFiles(fixtureFiles(dir), runecastData)).not.toThrow()
})

test('a file redefining a Runecast enchantment becomes an add-on with a warning', () => {
  const { project: p, warnings } = importFiles(fixtureFiles('addon-redefines'), runecastData)
  expect(p.addons.map(a => a.enchantment)).toEqual(['runecast:fortune'])
  expect(p.newEnchantments).toEqual([])
  expect(warnings).toHaveLength(1)
  expect(warnings[0]).toContain('runecast:fortune')
})

test('mixed mod id prefixes: first wins, others warned', () => {
  const add = (e: string) => JSON.stringify({ enchantment: e, recipes: [] })
  const { project: p, warnings } = importFiles(
    [{ name: 'a_fortune.json', data: add('runecast:fortune') }, { name: 'b_sharpness.json', data: add('runecast:sharpness') }],
    runecastData,
  )
  expect(p.modId).toBe('a')
  expect(warnings).toHaveLength(1)
  expect(warnings[0]).toContain('b')
})

test('broken JSON is skipped with a warning', () => {
  const { project: p, warnings } = importFiles(
    [{ name: 'x_bad.json', data: '{nope' }, { name: 'x_ores.json', data: '{"blocks":["x:tin_ore"]}' }],
    runecastData,
  )
  expect(p.fortuneOres).toEqual(['x:tin_ore'])
  expect(warnings.some(w => w.includes('x_bad.json'))).toBe(true)
})
