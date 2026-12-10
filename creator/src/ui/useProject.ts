import { useEffect, useMemo, useState } from 'react'
import { runecastData, vanillaIds } from '@/domain/data'
import { loadProject, saveProject } from '@/domain/storage'
import { emptyProject, type Issue, type Project } from '@/domain/types'
import { validate } from '@/domain/validate'

export type Selection = { kind: 'addon' | 'new'; index: number } | { kind: 'ores' } | null

/** The project, autosaved to this browser, with its validation issues. */
export function useProject() {
  const [project, setProject] = useState<Project>(() => {
    try { return loadProject(localStorage) ?? emptyProject } catch { return emptyProject } // storage may be blocked
  })
  useEffect(() => { try { saveProject(localStorage, project) } catch { /* storage blocked */ } }, [project])
  const issues: Issue[] = useMemo(() => validate(project, runecastData, vanillaIds), [project])
  return {
    project,
    issues,
    /** Edit a copy of the project; the copy becomes the new state. */
    update(edit: (draft: Project) => void) {
      setProject(p => {
        const draft = structuredClone(p)
        edit(draft)
        return draft
      })
    },
    replace: setProject,
    reset: () => setProject(emptyProject),
  }
}

export type ProjectApi = ReturnType<typeof useProject>
