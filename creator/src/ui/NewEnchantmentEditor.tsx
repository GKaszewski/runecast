import { PlusIcon, TrashIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ATTRIBUTES } from '@/domain/formulas'
import { MAX_NEW_LEVEL } from '@/domain/validate'
import { newRecipe } from './AddonEditor'
import { EffectEditor } from './EffectEditor'
import { IdInput, NumberInput, fieldProps } from './fields'
import { IssueList } from './IssueList'
import { Panel } from './Panel'
import { RecipeRow } from './RecipeRow'
import type { ProjectApi } from './useProject'

const snake = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
export const idFor = (modId: string, name: string) => `${modId || 'yourmod'}:${snake(name) || 'new_enchantment'}`

export function NewEnchantmentEditor({ api, index, onDeleted }: { api: ProjectApi; index: number; onDeleted(): void }) {
  const ench = api.project.newEnchantments[index]
  const prefix = `newEnchantments.${index}`
  // The id follows the name until the modder edits it themselves.
  const [idFollowsName, setIdFollowsName] = useState(ench.enchantment === idFor(api.project.modId, ench.displayName))
  const edit = (fn: (e: typeof ench) => void) => api.update(p => fn(p.newEnchantments[index]))
  return (
    <Panel title={ench.displayName || 'New enchantment'} subtitle={ench.enchantment}
      actions={
        <Button variant="destructive" size="sm" onClick={() => { api.update(p => { p.newEnchantments.splice(index, 1) }); onDeleted() }}>
          <TrashIcon data-icon="inline-start" />Delete enchantment
        </Button>
      }>
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex items-center gap-2">
          <Label htmlFor="ench-name" className="font-heading text-xs">Name</Label>
          <Input id="ench-name" value={ench.displayName} className="w-48" onChange={e => {
            const name = e.target.value
            edit(n => { n.displayName = name; if (idFollowsName) n.enchantment = idFor(api.project.modId, name) })
          }} />
        </span>
        <span className="flex items-center gap-2">
          <span className="font-heading text-xs">Id</span>
          <IdInput value={ench.enchantment} list="" placeholder="yourmod:edge" issues={api.issues} path={`${prefix}.enchantment`}
            onChange={v => { setIdFollowsName(false); edit(n => { n.enchantment = v }) }} />
        </span>
        <span className="flex items-center gap-2">
          <span className="font-heading text-xs">Max level</span>
          <NumberInput value={ench.maxLevel} min={1} issues={api.issues} path={`${prefix}.maxLevel`}
            onChange={v => edit(n => { n.maxLevel = v })} />
          <span className="text-sm text-muted-foreground">1–{MAX_NEW_LEVEL}; above V the game shows plain numbers</span>
        </span>
      </div>

      <h3 className="font-heading text-sm">Effects</h3>
      <div className="flex flex-col gap-3" {...fieldProps(api.issues, `${prefix}.effects`)} tabIndex={-1}>
        {ench.effects.map((e, k) => (
          <EffectEditor key={k} effect={e} maxLevel={ench.maxLevel} path={`${prefix}.effects.${k}`} issues={api.issues}
            edit={fn => edit(n => fn(n.effects[k]))} onRemove={() => edit(n => { n.effects.splice(k, 1) })} />
        ))}
      </div>
      <div>
        <Button variant="outline" onClick={() => edit(n => { n.effects.push({ ...ATTRIBUTES.attack_damage.defaultEffect }) })}>
          <PlusIcon data-icon="inline-start" />Add effect
        </Button>
      </div>

      <h3 className="font-heading text-sm">Recipes</h3>
      <div className="flex flex-col gap-3" data-path={`${prefix}.recipes`} tabIndex={-1}>
        {ench.recipes.map((r, k) => (
          <RecipeRow key={k} recipe={r} path={`${prefix}.recipes.${k}`} issues={api.issues}
            edit={fn => edit(n => fn(n.recipes[k]))} onRemove={() => edit(n => { n.recipes.splice(k, 1) })} />
        ))}
      </div>
      <div>
        <Button onClick={() => edit(n => {
          const top = n.recipes.reduce((m, r) => (Number.isFinite(r.toLevel) ? Math.max(m, r.toLevel) : m), 0)
          n.recipes.push(newRecipe(Math.max(0, Math.min(top, (Number.isFinite(n.maxLevel) ? n.maxLevel : 1) - 1))))
        })}><PlusIcon data-icon="inline-start" />Add recipe</Button>
      </div>
      <IssueList issues={api.issues} prefix={prefix} />
    </Panel>
  )
}
