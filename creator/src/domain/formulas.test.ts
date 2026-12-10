import { expect, test } from 'bun:test'
import { ATTRIBUTES, evaluate, previewRows } from './formulas'

test('evaluate matches Runecast Formula.java', () => {
  expect(evaluate({ attribute: 'mining_speed', shape: 'additive_multiplier', perLevel: 0.3 }, 5)).toBeCloseTo(2.5)
  const fall = { attribute: 'fall_damage_reduction', shape: 'reductive', perLevel: 0.2, cap: 0.8 } as const
  expect(evaluate(fall, 4)).toBeCloseTo(0.2)
  expect(evaluate(fall, 5)).toBeCloseTo(0.2)
  expect(evaluate({ attribute: 'durability_skip_chance', shape: 'inverse_chance', denominator: 1 }, 3)).toBeCloseTo(0.25)
  expect(evaluate({ attribute: 'loot_bonus', shape: 'additive_flat', perLevel: 1 }, 2)).toBe(2)
})

test('preview has one row per level with readable text', () => {
  const rows = previewRows({ attribute: 'attack_damage', shape: 'additive_flat', perLevel: 1 }, 2)
  expect(rows.map(r => r.level)).toEqual([1, 2])
  expect(rows[0].text).toBe('+1 damage')
  expect(rows[1].text).toBe('+2 damage')
})

test('every attribute has a default effect using its own attribute', () => {
  for (const [id, a] of Object.entries(ATTRIBUTES)) {
    expect(a.defaultEffect.attribute).toBe(id as never)
    expect(a.readsFrom.length).toBeGreaterThan(0)
  }
})
