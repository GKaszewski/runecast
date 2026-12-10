import { CaretDownIcon, PlusIcon, TrashIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { runecastData } from '@/domain/data'
import type { Recipe } from '@/domain/types'
import { IssueList } from './IssueList'
import { Panel } from './Panel'
import { RecipeRow } from './RecipeRow'
import type { ProjectApi } from './useProject'

const roman = (n: number) => ['', 'I', 'II', 'III', 'IV', 'V'][n] ?? String(n)
export const newRecipe = (fromLevel = 0): Recipe => ({ fromLevel, toLevel: fromLevel + 1, targets: [''], ingredients: [{ item: '', count: 1 }] })

/** Recipes the modder adds to one of Runecast's enchantments, with Runecast's own shown for reference. */
export function AddonEditor({ api, index, onDeleted }: { api: ProjectApi; index: number; onDeleted(): void }) {
  const addon = api.project.addons[index]
  const base = runecastData.enchantments.find(e => e.enchantment === addon.enchantment)
  const prefix = `addons.${index}`
  return (
    <Panel
      title={base?.displayName ?? addon.enchantment}
      subtitle={base ? `Runecast enchantment · max level ${roman(base.maxLevel)}` : addon.enchantment}
      actions={
        <Button variant="destructive" size="sm" onClick={() => { api.update(p => { p.addons.splice(index, 1) }); onDeleted() }}>
          <TrashIcon data-icon="inline-start" />Delete add-on
        </Button>
      }
    >
      <p data-path={`${prefix}.enchantment`} tabIndex={-1}>
        Add your mod's items to {base?.displayName ?? addon.enchantment}. Its effect and max level stay Runecast's.
        Recipes start at a level (0 = not enchanted yet) and give a higher one.
      </p>
      {base && (
        <Collapsible>
          <CollapsibleTrigger asChild>
            <Button variant="outline" size="sm"><CaretDownIcon data-icon="inline-start" />Runecast's own recipes ({base.recipes.length})</Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2 flex flex-col gap-2">
            {base.recipes.map((r, k) => <RecipeRow key={k} recipe={r} path={`runecast.${k}`} issues={[]} />)}
          </CollapsibleContent>
        </Collapsible>
      )}
      <div className="flex flex-col gap-3" data-path={`${prefix}.recipes`} tabIndex={-1}>
        {addon.recipes.map((r, k) => (
          <RecipeRow key={k} recipe={r} path={`${prefix}.recipes.${k}`} issues={api.issues}
            edit={fn => api.update(p => fn(p.addons[index].recipes[k]))}
            onRemove={() => api.update(p => { p.addons[index].recipes.splice(k, 1) })} />
        ))}
      </div>
      <div>
        <Button onClick={() => api.update(p => {
          const rs = p.addons[index].recipes
          const top = rs.reduce((m, r) => (Number.isFinite(r.toLevel) ? Math.max(m, r.toLevel) : m), 0)
          rs.push(newRecipe(Math.min(top, (base?.maxLevel ?? 1) - 1)))
        })}><PlusIcon data-icon="inline-start" />Add recipe</Button>
      </div>
      <IssueList issues={api.issues} prefix={prefix} />
    </Panel>
  )
}
