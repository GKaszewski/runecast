import { FilePlusIcon, UploadSimpleIcon } from '@phosphor-icons/react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { runecastData } from '@/domain/data'
import { importFiles } from '@/domain/import'
import type { Project } from '@/domain/types'
import { ConfirmDialog } from './ConfirmDialog'
import type { ProjectApi } from './useProject'

/** Import (JSON or zip) and New project, both confirmed because they replace the current work. */
export function ProjectActions({ api, onReplaced, onWarnings }: {
  api: ProjectApi; onReplaced(): void; onWarnings(w: string[]): void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<{ project: Project; warnings: string[] } | null>(null)
  const [confirmNew, setConfirmNew] = useState(false)

  async function pick(files: FileList | null) {
    if (!files?.length) return
    const read = await Promise.all([...files].map(async f => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })))
    setPending(importFiles(read, runecastData))
    if (input.current) input.current.value = ''
  }

  return (
    <>
      <input ref={input} type="file" accept=".json,.zip" multiple hidden onChange={e => pick(e.target.files)} />
      <Button variant="outline" onClick={() => input.current?.click()}><UploadSimpleIcon data-icon="inline-start" />Import</Button>
      <Button variant="outline" onClick={() => setConfirmNew(true)}><FilePlusIcon data-icon="inline-start" />New</Button>
      <ConfirmDialog open={pending !== null} title="Replace your current project?" confirm="Import"
        onCancel={() => setPending(null)}
        onConfirm={() => { api.replace(pending!.project); onWarnings(pending!.warnings); onReplaced(); setPending(null) }}>
        The imported files replace everything you have now. Download your current work first if you want to keep it.
      </ConfirmDialog>
      <ConfirmDialog open={confirmNew} title="Start a new project?" confirm="Start over"
        onCancel={() => setConfirmNew(false)}
        onConfirm={() => { api.reset(); onWarnings([]); onReplaced(); setConfirmNew(false) }}>
        This clears everything you have now. Download your current work first if you want to keep it.
      </ConfirmDialog>
    </>
  )
}
