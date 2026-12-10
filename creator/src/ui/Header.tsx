import { DownloadSimpleIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { runecastData } from '@/domain/data'
import { buildZip, toFiles } from '@/domain/serialize'
import { IdInput } from './fields'
import type { ProjectApi } from './useProject'

function download(name: string, bytes: Uint8Array) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/zip' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  URL.revokeObjectURL(url)
}

export function Header({ api, children }: { api: ProjectApi; children?: ReactNode }) {
  const errors = api.issues.filter(i => i.severity === 'error').length
  const warnings = api.issues.length - errors
  const files = toFiles(api.project)
  const blocked = errors > 0 || files.length === 0
  return (
    <header className="mc-panel flex flex-wrap items-center gap-4 p-3">
      <div className="flex flex-col">
        <h1 className="font-heading text-2xl leading-none">Runecast Creator</h1>
        <span className="text-sm text-muted-foreground">for Runecast v{runecastData.version}</span>
      </div>
      <div className="flex items-center gap-2">
        <Label htmlFor="mod-id" className="font-heading text-xs">Mod id</Label>
        <IdInput id="mod-id" value={api.project.modId} list="" placeholder="modernstructures" className="w-48"
          issues={api.issues} path="modId" onChange={v => api.update(p => { p.modId = v })} />
      </div>
      <span className="flex-1" />
      <span className="text-sm">
        <span className={errors ? 'text-destructive' : ''}>{errors} {errors === 1 ? 'error' : 'errors'}</span> · <span>{warnings} {warnings === 1 ? 'warning' : 'warnings'}</span>
      </span>
      {children}
      <Button disabled={blocked} title={blocked ? (errors ? 'Fix the errors first' : 'Nothing to download yet') : undefined}
        onClick={() => download(`${api.project.modId}-runecast.zip`, buildZip(files))}>
        <DownloadSimpleIcon data-icon="inline-start" />Download .zip
      </Button>
    </header>
  )
}
