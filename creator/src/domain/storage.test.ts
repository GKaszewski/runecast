import { expect, test } from 'bun:test'
import { loadProject, saveProject, STORAGE_KEY } from './storage'
import { emptyProject, type Project } from './types'

function fakeStorage(initial?: string): Storage {
  const m = new Map<string, string>()
  if (initial !== undefined) m.set(STORAGE_KEY, initial)
  return {
    getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: k => void m.delete(k),
    clear: () => m.clear(), key: () => null, get length() { return m.size },
  }
}

test('missing, corrupt or wrong-shape storage gives null', () => {
  expect(loadProject(fakeStorage())).toBeNull()
  expect(loadProject(fakeStorage('{not json'))).toBeNull()
  expect(loadProject(fakeStorage('{"foo":1}'))).toBeNull()
  expect(loadProject(fakeStorage('{"modId":"x","addons":{},"newEnchantments":[],"fortuneOres":[]}'))).toBeNull()
})

test('round trip', () => {
  const s = fakeStorage()
  const p: Project = { ...emptyProject, modId: 'x', fortuneOres: ['x:tin_ore'] }
  saveProject(s, p)
  expect(loadProject(s)).toEqual(p)
})

test('inner shape corruption gives null instead of crashing later', () => {
  const wrap = (inner: object) => JSON.stringify({ modId: 'x', addons: [], newEnchantments: [], fortuneOres: [], ...inner })
  expect(loadProject(fakeStorage(wrap({ addons: [null] })))).toBeNull()
  expect(loadProject(fakeStorage(wrap({ addons: [{}] })))).toBeNull()
  expect(loadProject(fakeStorage(wrap({ newEnchantments: [{ enchantment: 'a:b' }] })))).toBeNull()
  expect(loadProject(fakeStorage(wrap({ fortuneOres: [5] })))).toBeNull()
  const badShape = { enchantment: 'a:b', displayName: 'B', maxLevel: 1, recipes: [], effects: [{ attribute: 'attack_damage', shape: 'nope' }] }
  expect(loadProject(fakeStorage(wrap({ newEnchantments: [badShape] })))).toBeNull()
})

test('a cleared number field survives a reload and is still reported', () => {
  const s = fakeStorage()
  const p: Project = { ...emptyProject, modId: 'x', addons: [{ enchantment: 'runecast:fortune', recipes: [
    { fromLevel: 0, toLevel: NaN, targets: ['x:pick'], ingredients: [{ item: 'minecraft:flint', count: 1 }] }] }] }
  saveProject(s, p)
  const loaded = loadProject(s)
  expect(loaded).not.toBeNull()
  expect(Number.isInteger(loaded!.addons[0].recipes[0].toLevel)).toBe(false)
})
