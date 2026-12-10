import { PlusIcon, XIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { vanillaIds } from '@/domain/data'
import { ATTRIBUTES } from '@/domain/formulas'
import { AddonEditor, newRecipe } from '@/ui/AddonEditor'
import { IdLists } from '@/ui/fields'
import { Header } from '@/ui/Header'
import { IssueList } from '@/ui/IssueList'
import { NewEnchantmentEditor, idFor } from '@/ui/NewEnchantmentEditor'
import { OresEditor } from '@/ui/OresEditor'
import { Panel } from '@/ui/Panel'
import { ProjectActions } from '@/ui/ProjectActions'
import { Entry, Heading, Sidebar } from '@/ui/Sidebar'
import { useProject, type Selection } from '@/ui/useProject'

export default function App() {
  const api = useProject()
  const [selection, select] = useState<Selection>(null)
  const [warnings, setWarnings] = useState<string[]>([])
  const { project } = api
  const current: Selection =
    selection?.kind === 'addon' && selection.index < project.addons.length ? selection
    : selection?.kind === 'new' && selection.index < project.newEnchantments.length ? selection
    : selection?.kind === 'ores' ? selection : null

  const extra = (
    <>
      <Heading>New enchantments</Heading>
      {project.newEnchantments.map((n, i) => (
        <Entry key={i} label={n.displayName || n.enchantment} prefix={`newEnchantments.${i}`} issues={api.issues}
          active={current?.kind === 'new' && current.index === i} onClick={() => select({ kind: 'new', index: i })} />
      ))}
      <Button variant="outline" size="sm" onClick={() => {
        api.update(p => {
          p.newEnchantments.push({
            enchantment: idFor(p.modId, 'New enchantment'), displayName: 'New enchantment', maxLevel: 2,
            effects: [{ ...ATTRIBUTES.attack_damage.defaultEffect }], recipes: [newRecipe()],
          })
        })
        select({ kind: 'new', index: project.newEnchantments.length })
      }}><PlusIcon data-icon="inline-start" />New enchantment</Button>
      <Heading>Fortune ores</Heading>
      <Entry label={`${project.fortuneOres.length} ores`} prefix="fortuneOres" issues={api.issues}
        active={current?.kind === 'ores'} onClick={() => select({ kind: 'ores' })} />
    </>
  )

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4 p-4">
      <IdLists items={vanillaIds.items} blocks={vanillaIds.blocks} />
      <Header api={api}>
        <ProjectActions api={api} onReplaced={() => select(null)} onWarnings={setWarnings} />
      </Header>
      {warnings.length > 0 && (
        <Alert className="mc-panel">
          <AlertTitle className="font-heading">Imported with notes</AlertTitle>
          <AlertDescription>
            <ul>{warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
          </AlertDescription>
          <Button variant="ghost" size="icon-sm" aria-label="Dismiss" className="absolute top-2 right-2" onClick={() => setWarnings([])}>
            <XIcon />
          </Button>
        </Alert>
      )}
      <div className="flex items-start gap-4">
        <Sidebar api={api} selection={current} select={select} extra={extra} />
        <main className="flex min-w-0 flex-1 flex-col gap-4">
          {current?.kind === 'addon' && <AddonEditor key={`a${current.index}`} api={api} index={current.index} onDeleted={() => select(null)} />}
          {current?.kind === 'new' && <NewEnchantmentEditor key={`n${current.index}`} api={api} index={current.index} onDeleted={() => select(null)} />}
          {current?.kind === 'ores' && <OresEditor api={api} />}
          {current === null && (
            <Panel title="Make your items enchantable">
              <p>
                Runecast enchants items thrown on the ground next to their ingredients. This tool writes the files that
                let your mod's items join in, without touching Runecast.
              </p>
              <ol className="list-decimal pl-6">
                <li>Enter your mod id at the top.</li>
                <li>Add your items to a Runecast enchantment, create a new enchantment, or list ores for Fortune.</li>
                <li>Fix anything marked in red, then download the zip.</li>
                <li>Unzip it into your mod's <code>src/main/resources</code> and build your mod.</li>
              </ol>
              <IssueList issues={api.issues} prefix="" />
            </Panel>
          )}
        </main>
      </div>
    </div>
  )
}
