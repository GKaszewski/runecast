import { PlusIcon, WarningIcon, XIcon } from '@phosphor-icons/react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { IdInput } from './fields'
import { IssueList } from './IssueList'
import { ItemSlot } from './ItemSlot'
import { Panel } from './Panel'
import type { ProjectApi } from './useProject'

export function OresEditor({ api }: { api: ProjectApi }) {
  return (
    <Panel title="Fortune ores" subtitle="Blocks Fortune gives extra drops for">
      <Alert>
        <WarningIcon />
        <AlertTitle className="font-heading">Only list real ores</AlertTitle>
        <AlertDescription>
          Only list ores whose drop can't be placed back as the same block, or Fortune duplicates items.
          An ore that drops itself (like iron or gold ore in Beta) must not be listed.
        </AlertDescription>
      </Alert>
      <div className="flex flex-col gap-2">
        {api.project.fortuneOres.map((o, i) => (
          <span key={i} className="flex items-center gap-2">
            <ItemSlot id={o} />
            <IdInput value={o} list="block-ids" placeholder="yourmod:tin_ore" issues={api.issues} path={`fortuneOres.${i}`}
              onChange={v => api.update(p => { p.fortuneOres[i] = v })} />
            <Button variant="ghost" size="icon-sm" aria-label="Remove ore" onClick={() => api.update(p => { p.fortuneOres.splice(i, 1) })}>
              <XIcon />
            </Button>
          </span>
        ))}
      </div>
      <div>
        <Button variant="outline" onClick={() => api.update(p => { p.fortuneOres.push('') })}><PlusIcon data-icon="inline-start" />Add ore</Button>
      </div>
      <IssueList issues={api.issues} prefix="fortuneOres" />
    </Panel>
  )
}
