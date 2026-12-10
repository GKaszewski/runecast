import { useState } from 'react'
import { vanillaIds } from '@/domain/data'
import { AddonEditor } from '@/ui/AddonEditor'
import { IdLists } from '@/ui/fields'
import { Header } from '@/ui/Header'
import { IssueList } from '@/ui/IssueList'
import { Panel } from '@/ui/Panel'
import { Sidebar } from '@/ui/Sidebar'
import { useProject, type Selection } from '@/ui/useProject'

export default function App() {
  const api = useProject()
  const [selection, select] = useState<Selection>(null)
  const valid = selection?.kind === 'addon' && selection.index < api.project.addons.length ? selection : null

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4 p-4">
      <IdLists items={vanillaIds.items} blocks={vanillaIds.blocks} />
      <Header api={api} />
      <div className="flex items-start gap-4">
        <Sidebar api={api} selection={valid} select={select} />
        <main className="flex min-w-0 flex-1 flex-col gap-4">
          {valid?.kind === 'addon' ? (
            <AddonEditor key={valid.index} api={api} index={valid.index} onDeleted={() => select(null)} />
          ) : (
            <Panel title="Make your items enchantable">
              <p>
                Runecast enchants items thrown on the ground with ingredients. This tool writes the files that let
                your mod's items join in. Pick a Runecast enchantment on the left to add your items to it, then
                download the zip and unzip it into your mod's <code>src/main/resources</code>.
              </p>
              <IssueList issues={api.issues} prefix="modId" />
            </Panel>
          )}
        </main>
      </div>
    </div>
  )
}
