import type { Project } from './types'

export const STORAGE_KEY = 'runecast-creator/project/v1'

function isProject(v: unknown): v is Project {
  const p = v as Project
  return typeof p === 'object' && p !== null && typeof p.modId === 'string'
    && Array.isArray(p.addons) && Array.isArray(p.newEnchantments) && Array.isArray(p.fortuneOres)
}

/** The saved project, or null when there is none or it can't be trusted. */
export function loadProject(storage: Storage): Project | null {
  try {
    const value = JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null')
    return isProject(value) ? value : null
  } catch {
    return null
  }
}

export function saveProject(storage: Storage, project: Project): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(project))
}
