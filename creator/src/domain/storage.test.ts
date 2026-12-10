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
