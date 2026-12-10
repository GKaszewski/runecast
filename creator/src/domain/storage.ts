import { isProject } from './shape'
import type { Project } from './types'

export const STORAGE_KEY = 'runecast-creator/project/v1'

/** The saved project, or null when there is none or it can't be trusted. */
export function loadProject(storage: Storage): Project | null {
  try {
    const value = JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null')
    return isProject(value) ? value : null
  } catch {
    return null
  }
}

/** Best effort: storage can be disabled or full; the app keeps working without it. */
export function saveProject(storage: Storage, project: Project): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(project))
  } catch {
    // not saved
  }
}
