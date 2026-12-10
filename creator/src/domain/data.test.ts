import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseRunecastData } from '../../scripts/gen-runecast-data'

const repo = join(import.meta.dir, '../../..')
const read = (dir: string) =>
  readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => readFileSync(join(dir, f), 'utf8'))

test('parses the real Runecast data', () => {
  const data = parseRunecastData(
    read(join(repo, 'src/main/resources/data/runecast/enchant_recipes')),
    read(join(repo, 'src/main/resources/data/runecast/fortune_ores')),
    readFileSync(join(repo, 'gradle.properties'), 'utf8'),
  )
  expect(data.version).toBe('1.0.0')
  const fortune = data.enchantments.find(e => e.enchantment === 'runecast:fortune')!
  expect(fortune.maxLevel).toBe(2)
  expect(fortune.displayName).toBe('Fortune')
  expect(fortune.recipes[0]).toMatchObject({ fromLevel: 0, toLevel: 1 })
  expect(fortune.recipes[0].ingredients[0]).toEqual({ item: 'minecraft:dye', meta: 4, count: 8 })
  expect(fortune.effects[0]).toEqual({ attribute: 'loot_bonus', shape: 'additive_flat', perLevel: 1 })
  const aqua = data.enchantments.find(e => e.enchantment === 'runecast:aqua_affinity')!
  expect(aqua.effects[0]).toEqual({ custom: 'runecast:underwater_mining_boost' })
  expect(data.fortuneOres).toContain('minecraft:redstone_ore_lit')
})
